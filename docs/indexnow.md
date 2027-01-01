# IndexNow

PLAIGROUND publishes an IndexNow key at the site root:

- Key file: `https://www.wannaplai.com/a25087d99653c01f46f0584f88f41cfd.txt`
- Key: `a25087d99653c01f46f0584f88f41cfd`

The file body is the key and nothing else.

## Ping after a public page change

Send the changed URLs to IndexNow. One URL:

```
https://api.indexnow.org/indexnow?url=https://www.wannaplai.com/free&key=a25087d99653c01f46f0584f88f41cfd
```

Several URLs, as JSON:

```
curl -X POST "https://api.indexnow.org/indexnow" \
  -H "Content-Type: application/json; charset=utf-8" \
  -d '{
    "host": "www.wannaplai.com",
    "key": "a25087d99653c01f46f0584f88f41cfd",
    "keyLocation": "https://www.wannaplai.com/a25087d99653c01f46f0584f88f41cfd.txt",
    "urlList": [
      "https://www.wannaplai.com/",
      "https://www.wannaplai.com/free",
      "https://www.wannaplai.com/vs/distrokid"
    ]
  }'
```

A 200 or 202 response means IndexNow accepted the ping. Bing and other IndexNow partners can share the same submission.

Do not ping `/api/` or `/admin` URLs.
