#!/usr/bin/env python3
"""Build CurbRay's homestead lookup from the Florida DOR NAL tax roll for Miami-Dade.

Usage: python3 tools/build_homestead.py "Dade 23 Final NAL 2026.zip" data/hx

Download the zip from https://floridarevenue.com/property/dataportal (Tax Roll Data Files > NAL > <year>F).
Writes one small text file per 6-digit folio prefix (7-digit folio suffixes, one per line) plus index.json.
Only the homestead flag is kept (JV_HMSTD > 0 or EXMPT_01 > 0). Age-based exemptions are deliberately
ignored: scoring by age is a Fair Housing risk.
"""
import csv, io, json, os, re, sys, zipfile
from collections import defaultdict

src, out = sys.argv[1], sys.argv[2]
z = zipfile.ZipFile(src)
name = next(n for n in z.namelist() if n.lower().endswith('.csv'))
chunks, total, year = defaultdict(list), 0, None
with z.open(name) as fh:
    for row in csv.DictReader(io.TextIOWrapper(fh, encoding='latin-1', newline='')):
        year = year or row.get('ASMNT_YR')
        try:
            h = float(row.get('JV_HMSTD') or 0) > 0 or float(row.get('EXMPT_01') or 0) > 0
        except ValueError:
            h = False
        pid = row.get('PARCEL_ID', '')
        if h and re.fullmatch(r'\d{13}', pid):
            chunks[pid[:6]].append(pid[6:]); total += 1
os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    if f.endswith('.txt'): os.remove(os.path.join(out, f))
for k, v in chunks.items():
    with open(os.path.join(out, k + '.txt'), 'w') as f: f.write('\n'.join(sorted(v)) + '\n')
json.dump({'source': 'Florida DOR final NAL tax roll, Miami-Dade (county 23)', 'file': os.path.basename(src),
           'roll_year': year, 'homesteads': total, 'chunks': sorted(chunks)}, open(os.path.join(out, 'index.json'), 'w'))
print(f'{total} homestead folios in {len(chunks)} chunks, roll year {year}')
