# WishSync v1.2.6 - Excel Summary Reports

Release **v1.2.6** adds a downloadable Excel report so each branch's birthday wish activity can be reviewed and shared.

### What's Changed

- **Generate Report (Excel):**
  - New **Generate Report** button next to **Export CSV** on the dashboard.
  - Choose a **From / To** date range and a branch (or All Branches), then click **Download Excel**.
  - The `.xlsx` file contains a **Summary** sheet with one row per branch: **Wishes Sent**, **Failed Attempts**, **Pending Today**, **Upcoming (7 Days)**, plus a **Total** row.
  - Manual sends that don't belong to a branch are grouped under **Manual / Other**.
- **Failed send tracking:**
  - Failed WhatsApp dispatches (invalid number, WhatsApp not connected, send errors) are now recorded in the delivery log so reports can count them. Counting starts from this version.

### Notes

- **Wishes Sent** and **Failed Attempts** cover the selected period.
- **Pending Today** and **Upcoming (7 Days)** show the live roster at the moment the report is generated.

---

### Windows Desktop Packages

| Asset | Type | Architecture | Description |
|---|---|---|---|
| **WishSync Setup 1.2.6.exe** | **NSIS Setup Installer** | `x64` | Standard Windows setup installer with desktop and start menu shortcuts |
| **WishSync 1.2.6.exe** | **Standalone Portable** | `x64` | Standalone portable executable requiring zero installation |

---
**Engineering by Mahima Paseda** · [www.mahimapaseda.lk](https://www.mahimapaseda.lk)
