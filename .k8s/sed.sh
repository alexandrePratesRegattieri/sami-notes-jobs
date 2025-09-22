#!/bin/bash

set -euo pipefail

for file in "${CI_ENVIRONMENT}"/*
do
  if [ -f "$file" ]; then
    sed -i "s/#GOOGLE_PROJECT_ID#/${GOOGLE_PROJECT_ID}/g" "$file"
    sed -i "s/#CIRCLE_PROJECT_REPONAME#/${CIRCLE_PROJECT_REPONAME}/g" "$file"

    kind=$(yq eval -o=json "$file" | jq '.kind' | tr -d '"')

    if [ "$kind" == "CronJob" ]; then
      container_name=$(yq eval -o=json "$file" | jq '.metadata.name' | tr -d '"')
      sed -i "s/#CONTAINER_NAME#/${container_name}/g" "$file"
    fi
  fi
done
