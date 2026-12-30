# Claude Code Review の動作確認

[PR #13](https://github.com/u-one/model-train-manager/pull/13) の失敗が再現するか、[PR #14](https://github.com/u-one/model-train-manager/pull/14) で確認する。

ワークフローを変更すると検証でレビューがスキップされたため、main と同じ定義で実行する。ジョブの成否に加え、Claude の初期化と実行結果をログで確認する。
