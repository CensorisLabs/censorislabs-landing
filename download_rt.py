import json, os, urllib.request
d = json.load(open(r'C:\Users\hairyballs467\AppData\Local\Temp\rtree2.json'))
base = 'https://raw.githubusercontent.com/CensorisLabs/censorislabs-landing/main/public/reading-tracker/'
root = 'public/reading-tracker'
for x in d['tree']:
    if x['type'] != 'blob':
        continue
    rel = x['path']
    dest = os.path.join(root, rel)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    url = base + rel
    print('downloading', rel)
    urllib.request.urlretrieve(url, dest)
print('done')
