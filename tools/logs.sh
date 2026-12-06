timeout 100 bash env.sh npx -y wrangler@4 d1 execute satori-logs --remote --json --command "$1" 2>/dev/null | python3 -c "import json,sys; [print(r) for r in json.load(sys.stdin)[0]['results']]"
