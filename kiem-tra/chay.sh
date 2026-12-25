#!/usr/bin/env bash
# Chạy hết các bước kiểm tra: bash kiem-tra/chay.sh [file TKB thật .xlsx]
# Không đưa file thì chỉ dùng file giả do tao-file.py tạo. Đưa file thật thì kiểm tra thêm bộ giải trên file đó.
cd "$(dirname "$0")" || exit 1; LOI=0
python3 -c "import openpyxl, playwright" 2>/dev/null || pip install -q openpyxl playwright --break-system-packages
python3 tao-file.py || exit 1
node tinh.mjs && python3 vet-can.py || LOI=1
if [ -n "$1" ]; then T=$(realpath "$OLDPWD/$1" 2>/dev/null || realpath "$1"); node tinh.mjs "$T" && python3 vet-can.py "$T" || LOI=1; fi
python3 -m http.server 8123 --directory .. >/dev/null 2>&1 & MAY=$!; trap 'kill $MAY 2>/dev/null' EXIT; sleep 1
python3 trang.py || LOI=1
[ $LOI = 0 ] && echo "TẤT CẢ ĐỀU ĐÚNG" || echo "CÓ CHỖ SAI, xem ở trên"; exit $LOI
