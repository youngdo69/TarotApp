#!/usr/bin/env bash
# Run once in Google Cloud Shell with project creation and IAM permissions.
set -euo pipefail
live=youngdo69-tarotapp
dev=goodtarot-dev-960361149
number=599931585526
pool=tarot-actions
[[ $(gcloud projects describe "$live" --format='value(projectNumber)') == "$number" ]] || { echo "운영 프로젝트 접근 권한을 확인하세요."; exit 1; }
if ! gcloud projects describe "$dev" >/dev/null 2>&1; then
  gcloud projects create "$dev" --name="Goodtarot Development" --labels=tarot-repo=960361149
fi
gcloud services enable firebase.googleapis.com iam.googleapis.com iamcredentials.googleapis.com --project="$dev"
api() {
  curl --fail-with-body -sS -H "Authorization: Bearer $(gcloud auth print-access-token)" -H 'Content-Type: application/json' "$@"
}
manager=https://firebase.googleapis.com/v1beta1
if ! api "$manager/projects/$dev" >/dev/null; then
  op=$(api -d '{}' "$manager/projects/$dev:addFirebase" | jq -er .name)
  for i in {1..60}; do
    result=$(api "$manager/$op")
    if jq -e '.done' <<<"$result" >/dev/null; then
      jq -e 'has("error") | not' <<<"$result" >/dev/null || { echo "$result"; exit 1; }
      break
    fi
    sleep 5
  done
  api "$manager/projects/$dev" >/dev/null
fi
gcloud services enable firebasehosting.googleapis.com --project="$dev"
sites="https://firebasehosting.googleapis.com/v1beta1/projects/$dev/sites"
if ! api "$sites/$dev" >/dev/null; then
  api -d '{}' "$sites?siteId=$dev"
fi
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project="$live"
pools=(gcloud iam workload-identity-pools)
scope=(--project="$live" --location=global)
if ! "${pools[@]}" describe "$pool" "${scope[@]}" >/dev/null 2>&1; then
  "${pools[@]}" create "$pool" "${scope[@]}" --display-name="Tarot GitHub Hosting"
fi
providers=("${pools[@]}" providers)
scope+=(--workload-identity-pool="$pool")
condition="assertion.repository_id=='960361149' && assertion.repository_owner_id=='67508881' && assertion.event_name=='push' && assertion.ref in ['refs/heads/develop','refs/heads/production'] && assertion.workflow_ref=='youngdo69/TarotApp/.github/workflows/hosting.yml@'+assertion.ref"
mapping='google.subject=assertion.sub,attribute.branch=assertion.ref.extract("refs/heads/{branch}")'
existing=$("${providers[@]}" list "${scope[@]}" --format='value(name)')
if [[ -z "$existing" ]]; then
  "${providers[@]}" create-oidc github "${scope[@]}" --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping="$mapping" --attribute-condition="$condition"
else
  config=$("${providers[@]}" describe github "${scope[@]}" --format=json)
  [[ "$existing" == */providers/github && "$existing" != *$'\n'* ]]
  jq -e --arg cond "$condition" '.attributeCondition==$cond and .oidc.issuerUri=="https://token.actions.githubusercontent.com" and .attributeMapping["attribute.branch"]=="assertion.ref.extract(\"refs/heads/{branch}\")"' <<<"$config" >/dev/null || { echo "기존 공급자 설정이 다릅니다."; exit 1; }
fi
for branch in develop production; do
  project=$dev
  if [[ $branch == production ]]; then project=$live; fi
  account="hosting-$branch@$project.iam.gserviceaccount.com"
  if ! gcloud iam service-accounts describe "$account" --project="$project" >/dev/null 2>&1; then
    gcloud iam service-accounts create "hosting-$branch" --project="$project" --display-name="Tarot Hosting $branch"
    sleep 10
  fi
  gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:$account" --role=roles/firebasehosting.admin --condition=None --quiet >/dev/null
  gcloud iam service-accounts add-iam-policy-binding "$account" --project="$project" --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/$number/locations/global/workloadIdentityPools/$pool/attribute.branch/$branch" --quiet >/dev/null
done
echo "배포 권한 연결 완료. 다음 develop 변경부터 테스트 사이트에 배포됩니다."
