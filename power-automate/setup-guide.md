# Power Automate Flow Setup Guide
## PermitFlow — Permit Status Notification Flow

> **Time required**: ~15 minutes | **Tenant required**: M365 Developer (free)

---

## Prerequisites
- [ ] M365 Developer tenant active at https://developer.microsoft.com/microsoft-365/dev-program
- [ ] Sign in to Power Automate at https://make.powerautomate.com with your dev tenant account
- [ ] C# API running (for the callback step to work)

---

## Option A: Build from Scratch (Recommended for Resume Accuracy)

### Step 1: Create a New Flow
1. Go to https://make.powerautomate.com
2. Click **+ Create** → **Instant cloud flow**
3. Flow name: `PermitFlow — Status Change Notification`
4. Trigger: search for **"When an HTTP request is received"** → select it
5. Click **Create**

### Step 2: Configure the HTTP Trigger
1. In the trigger card, click **"Use sample payload to generate schema"**
2. Paste this JSON:
```json
{
  "permitId": 42,
  "applicantName": "Jane Smith",
  "applicantEmail": "jane.smith@example.com",
  "permitType": "Building",
  "oldStatus": "Submitted",
  "newStatus": "DocumentsMissing",
  "notes": "Missing structural calculations and energy compliance docs",
  "reviewerName": "Carlos Rivera"
}
```
3. Click **Done** — Power Automate auto-generates the JSON Schema
4. **Save the flow** — the HTTP POST URL appears after the first save. **Copy it now** — this is your webhook endpoint. Store it in your C# API's `appsettings.json` under `PowerAutomate:WebhookUrl`.

### Step 3: Add a Condition — Check the New Status
1. Click **+ New step** → search **Condition**
2. Configure: `newStatus` (from dynamic content) `is equal to` `DocumentsMissing`

### Step 4: True Branch — Send "Documents Missing" Email
1. In the **If yes** branch, click **Add an action**
2. Search **"Send an email (V2)"** → select the Outlook connector
3. Configure:
   - **To**: `applicantEmail` (dynamic content)
   - **Subject**: `📄 Action Required: Missing Documents — Permit #` + `permitId`
   - **Body**: Copy the HTML from `flow-definition.json` → `Send_Documents_Missing_Email` → body
   - Toggle **Is HTML** to **Yes**
   - **Importance**: High

### Step 5: False Branch — Check if Approved
1. In the **If no** branch, add another **Condition**
2. `newStatus` `is equal to` `Approved`
3. True branch: Add **Send an email** with the approval email template
4. False branch: Add **Send an email** with the generic status update template

### Step 6: Add Callback to C# API
1. After both branches (at the main flow level), click **+ New step**
2. Search **HTTP** → select **HTTP** (premium connector)
   - **Method**: POST
   - **URI**: `http://localhost:5000/api/permits/` + `permitId` + `/notify`
   - **Headers**: `Content-Type: application/json`
   - **Body**:
   ```json
   {
     "action": "StatusChangeNotificationSent",
     "newStatus": "@{triggerBody()?['newStatus']}",
     "automatedBy": "PowerAutomate"
   }
   ```

> **Note**: If you don't have a Premium license for the HTTP connector, you can substitute with a **SharePoint** list update (SharePoint connector is standard) as an alternative automation proof.

### Step 7: Add a Response Action
1. Final step: add **Response** action
2. Status Code: `200`
3. Body:
```json
{
  "status": "processed",
  "permitId": "@{triggerBody()?['permitId']}",
  "notificationSent": true
}
```
4. Headers: `Content-Type: application/json`

### Step 8: Save and Test
1. Click **Save**
2. Copy the HTTP POST URL from the trigger card
3. Open Postman (or use curl):
```bash
curl -X POST "<your-flow-url>" \
  -H "Content-Type: application/json" \
  -d '{
    "permitId": 1,
    "applicantName": "Test User",
    "applicantEmail": "your-m365-email@yourtenant.onmicrosoft.com",
    "permitType": "Building",
    "oldStatus": "Submitted",
    "newStatus": "DocumentsMissing",
    "notes": "Please upload Structural Calculations",
    "reviewerName": "Test Reviewer"
  }'
```
4. Check your M365 email inbox — you should receive the formatted notification email
5. Take a screenshot of the **Flow run history** showing a successful run ✅

---

## Option B: Import the Flow Package
> Use this if you want to get started faster

1. Go to https://make.powerautomate.com
2. **My flows** → **Import** → **Import Package (Legacy)**
3. Upload `power-automate/PermitNotificationFlow.zip`
4. Map the connections when prompted (Outlook, HTTP)
5. Click **Import**
6. After import: open the flow, find the HTTP trigger, save → copy the generated URL

---

## Step 9: Connect the C# API to the Flow

Add the webhook URL to your C# API configuration:

**appsettings.Development.json:**
```json
{
  "PowerAutomate": {
    "WebhookUrl": "https://prod2-XX.westus.logic.azure.com:443/workflows/..."
  }
}
```

Or as an environment variable:
```bash
export PowerAutomate__WebhookUrl="https://prod2-XX.westus.logic.azure.com:443/workflows/..."
```

The C# API's `PermitsController.UpdateStatus` endpoint will automatically POST to this URL when any permit status changes.

---

## Documenting for Your Resume/Portfolio

Take these screenshots for your README:
1. **Flow Designer overview** — showing all steps/branches
2. **Flow run history** — showing successful executions
3. **The email received** — in your M365 Outlook inbox
4. **The HTTP trigger card** — showing the generated webhook URL (blur the actual URL for security)

---

## Troubleshooting

| Issue | Solution |
|---|---|
| Flow URL not visible | Save the flow first — URL only appears after save |
| Email not received | Check Outlook connector is authenticated with your M365 account |
| HTTP callback fails | Ensure C# API is running and accessible; for testing use ngrok |
| "Invalid schema" error | Use the sample payload generator, not hand-typed JSON schema |
