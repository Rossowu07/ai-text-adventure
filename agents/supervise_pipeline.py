name: AI Game Company Pipeline

on:
  issues:
    types: [opened]
  issue_comment:
    types: [created]

permissions:
  contents: write
  issues: write
  pull-requests: write

jobs:
  run-ai-company:
    if: ${{ !github.event.issue.pull_request && github.actor != 'github-actions[bot]' }}
    runs-on: ubuntu-latest
    steps:
      - name: 1. 檢出程式碼
        uses: actions/checkout@v4

      - name: 2. 安裝 Python 與套件
        uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - run: pip install -r requirements.txt

      - name: 3. AI 主管審核、討論與派單
        id: manager
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
          DISCORD_WEBHOOK_URL: ${{ secrets.DISCORD_WEBHOOK_URL }}
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          GITHUB_REPO: ${{ github.repository }}
          EVENT_NAME: ${{ github.event_name }}
          ISSUE_NUMBER: ${{ github.event.issue.number }}
          ISSUE_TITLE: ${{ github.event.issue.title }}
          ISSUE_BODY: ${{ github.event.issue.body }}
          COMMENT_BODY: ${{ github.event.comment.body }}
        run: python agents/manager.py

      - name: 4. AI 主管監督各部門完工（含退回督促與進度回報）
        if: steps.manager.outputs.needs_dev == 'true' || steps.manager.outputs.needs_art == 'true'
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
          DISCORD_WEBHOOK_URL: ${{ secrets.DISCORD_WEBHOOK_URL }}
          ISSUE_NUMBER: ${{ github.event.issue.number }}
          ISSUE_TITLE: ${{ github.event.issue.title }}
          NEEDS_DEV: ${{ steps.manager.outputs.needs_dev }}
          NEEDS_ART: ${{ steps.manager.outputs.needs_art }}
        run: python agents/supervise_pipeline.py

      - name: 5. 提交變更並建立 PR
        if: steps.manager.outputs.needs_dev == 'true' || steps.manager.outputs.needs_art == 'true'
        id: git_pr
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          BRANCH="agent/issue-${{ github.event.issue.number }}-${{ github.run_id }}"
          git config user.name "AI Game Company Bot"
          git config user.email "ai-company-bot@users.noreply.github.com"
          git checkout -b "$BRANCH"
          git add index.html style.css engine.js data/story.json
          if [ -d "assets/scenes" ]; then
            git add assets/scenes/
          fi
          if git diff --cached --quiet; then
            echo "has_changes=false" >> "$GITHUB_OUTPUT"
            exit 0
          fi
          git commit -m "feat: 依據 Issue #${{ github.event.issue.number }} 更新遊戲程式與美術"
          git push origin "$BRANCH"
          PR_URL=$(gh pr create \
            --title "🤖 [AI 團隊] 處理 Issue #${{ github.event.issue.number }}：${{ github.event.issue.title }}" \
            --body "Closes #${{ github.event.issue.number }}\n\n由 AI 程式部／偵錯部／美術部自動產出，請確認資安體檢報告後合併上線。" \
            --base main \
            --head "$BRANCH")
          PR_NUM=$(echo "$PR_URL" | awk -F'/' '{print $NF}')
          echo "has_changes=true" >> "$GITHUB_OUTPUT"
          echo "pr_url=$PR_URL" >> "$GITHUB_OUTPUT"
          echo "pr_num=$PR_NUM" >> "$GITHUB_OUTPUT"

      - name: 6. 資安 Agent 體檢並通知董事長審批
        if: steps.git_pr.outputs.has_changes == 'true'
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          GITHUB_REPO: ${{ github.repository }}
          DISCORD_WEBHOOK_URL: ${{ secrets.DISCORD_WEBHOOK_URL }}
          PR_NUMBER: ${{ steps.git_pr.outputs.pr_num }}
          PR_URL: ${{ steps.git_pr.outputs.pr_url }}
        run: python agents/sec_agent.py
