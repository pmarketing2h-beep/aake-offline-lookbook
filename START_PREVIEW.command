#!/bin/bash
cd "$(dirname "$0")"
echo "Starting AAKE® OFFLINE Local Preview at http://localhost:8080 ..."
echo "Live Editor Mode: http://localhost:8080/?edit=true"
(sleep 1 && open "http://localhost:8080") &
python3 -m http.server 8080
