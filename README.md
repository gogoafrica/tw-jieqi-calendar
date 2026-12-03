# 台灣二十四節氣、四離日、四絕日與假日

行事曆涵蓋 2020 至 2126 年，包含台灣時間的二十四節氣，以及每年的四離日與四絕日。離日是春分、夏至、秋分、冬至的前一天。絕日是立春、立夏、立秋、立冬的前一天。

台灣假日涵蓋 TaiwanCalendar 已公布的年份，包含國定假日、補假及調整放假。一般週末與補班日不列入。最新範圍與資料版本見 [假日來源紀錄](holiday-source.json)。

2036 年起的節氣以標題顯示交節時間，讓加入假日後的訂閱檔維持在 1 MB 以下。

發布後，可在電腦版 Google 日曆選「其他日曆 → ＋ → 加入日曆網址」，貼上 `https://<帳號>.github.io/tw-jieqi-calendar/solar_terms.ics`。

## 發布與更新

GitHub Actions 每週一台灣時間 09:17 重新檢查 TaiwanCalendar 的所有年份，將更正與新年度匯入同一個訂閱檔。若要提前重新整理，可在 Actions 執行 **Sync Taiwan holidays and publish**。

若需重新產生節氣資料，將新版 `solar_terms.ics` 提交到同一路徑。發布流程會重新加入假日。

## 來源

行事曆以 [TW_ics](https://github.com/Sunstar22611900/TW_ics) 產生，保留其 [MIT 授權聲明](LICENSE)。節氣時刻來自 [Yuk Tung Liu 的 ChineseCalendar](https://github.com/ytliu0/ChineseCalendar)。

假日取自政府資料開放平臺的[政府行政機關辦公日曆表](https://data.gov.tw/dataset/14718)，由 [ruyut/TaiwanCalendar](https://github.com/ruyut/TaiwanCalendar) 整理並依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授權。本專案擷取放假日期，轉換為全天事件並合併到訂閱檔。
