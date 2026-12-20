# aircraft-maintenance-calculator
Aircraft Maintenance Calculator

## 環境別の配信物

リポジトリ直下はローカル開発用です。公開先には承認後に Python 3 で生成したディレクトリの内容のみを使用します。出力先は毎回新しいディレクトリを指定します。

- テスト用の正式生成は `python3 tools/build.py test /tmp/amc-test` です。icons/test/ の承認済み画像4種を使用します。
- 本番用の生成は `python3 tools/build.py production /tmp/amc-production` です。生成だけでは公開されません。

同じソースから両方を生成し、HTMLの環境指定・タイトル・noindex・Apple向け名称、manifestの名称、アイコン4種だけが差分であることを確認します。出力を手編集せず、検証した内容を使用してください。公開前に版番号6箇所を揃え、既存SWからの更新を検証してください。v2.8はテスト検証中です。公開には別途承認が必要です。

保存先は配信物の指定と正規URLの両方が一致する場合のみ本番またはテストになります。ローカルではパス別の保存領域を使用します。
