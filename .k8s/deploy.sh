#!/bin/bash

set -euo pipefail

kubectl apply -f "${CI_ENVIRONMENT}"/

for file in "${CI_ENVIRONMENT}"/*
do
  if [ -f "$file" ]; then
    kind=$(yq eval -o=json "$file" | jq '.kind' | tr -d '"')

    if [ "$kind" == "CronJob" ]; then
      job_name=$(yq eval -o=json "$file" | jq '.metadata.name' | tr -d '"')

      kubectl set image cronjob/"${job_name}" "${job_name}"=gcr.io/"${GOOGLE_PROJECT_ID}"/"${CIRCLE_PROJECT_REPONAME}":"${CIRCLE_SHA1}"
    fi
  fi
done
