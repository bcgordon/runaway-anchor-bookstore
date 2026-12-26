#!/bin/zsh
# look.sh <folder> [bake keep]: every picture, and three sheets of them
node tools/shoot.mjs $1 ${@:2} 2>&1 | grep -v 404
python3 tools/sheet.py $1 $1-1.jpg street front along coffee cds enter & python3 tools/sheet.py $1 $1-2.jpg reading shelves shut open down arrive & python3 tools/sheet.py $1 $1-3.jpg barside stool booth records deck window & wait
