#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p roster ../public/assets/models
for n in "${@}";do
 blender -b -t 4 --python-exit-code 1 -P tools/model.py -- "$n" --blend >"/tmp/jianghu-$n.log" 2>&1 || { tail -20 "/tmp/jianghu-$n.log";exit 1; }
 echo "Exported $n"
done
