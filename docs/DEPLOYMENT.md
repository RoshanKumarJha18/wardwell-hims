# Deploy Wardwell

The deployment has two parts. MongoDB Atlas stores the records. One Render web service serves the React app and Express API from the same HTTPS address.

## 1. Put the project on GitHub

If the repository already appears in your GitHub account, continue to step 2. Otherwise, create an empty repository named `wardwell-hims`. Leave the initial README, licence and gitignore options unchecked because this project already has a commit history. For a private repository, grant the reviewer access before submission. [Create a GitHub repository](https://github.com/new) · [GitHub's existing-project guide](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

In PowerShell, open this project's folder and run the following commands, replacing `YOUR-USERNAME` with the repository owner. If Git asks for authentication, use its browser sign-in.

```powershell
git remote add origin https://github.com/YOUR-USERNAME/wardwell-hims.git
git push -u origin main
```

If `origin` already exists, use `git remote -v` to check that it points at the intended repository before pushing.

## 2. Create the demo database

Create an Atlas project and cluster for the assignment. Under **Database Access**, create a database user with read/write access to `wardwell_demo`. Save the generated password privately. In the cluster, choose **Connect → Drivers → Node.js** and copy the connection string. [Atlas connection guide](https://www.mongodb.com/docs/atlas/driver-connection/)

In the copied URI, insert the database user's password and put `wardwell_demo` after the host. Preserve the options from Atlas. Percent-encode special characters in the username or password. The example below shows the shape of the URI.

```text
mongodb+srv://DB_USER:ENCODED_PASSWORD@CLUSTER_HOST/wardwell_demo?retryWrites=true&w=majority
```

## 3. Deploy the Render Blueprint

1. Sign in to Render. Choose **New → Blueprint** and connect your GitHub repository.
2. Select branch `main`. The Blueprint path is `render.yaml` at the repository root.
3. Enter the Atlas URI when Render prompts for `MONGODB_URI`. Review the proposed service and click **Deploy Blueprint**. The configuration requests a free web service and generates `DEMO_PASSWORD`.
4. Open the created service, choose **Connect → Outbound** and copy the listed IP ranges. In Atlas **Network Access**, add those ranges to the IP access list. If the first startup already failed the MongoDB connection check, redeploy the latest commit.
5. Wait for a successful deploy. The build compiles React. Startup seeds the demo data and serves the application. Open the HTTPS URL displayed on the service page.

[Render Blueprint setup](https://render.com/docs/infrastructure-as-code) · [Find outbound IP ranges](https://render.com/docs/outbound-ip-addresses)

## 4. Check the public submission

- Open the hosted URL in a private browser window. Choose **Admin** under Reviewer access and confirm the dashboard loads.
- Open the same origin with `/api/health` appended. Expect a 200 response with `"database": "connected"`.
- Complete a small test booking and reload the page to verify persistence.
- Share the GitHub repository, the hosted frontend URL, the health URL, and the repository link to `docs/WALKTHROUGH.md`. For password sign-in, send the **demo** email and the host's generated `DEMO_PASSWORD` to the reviewer privately.

## If a deployment stalls

| Symptom | Check |
| --- | --- |
| Seed or startup reports a database error | Verify the URI contains the database name, the database user's password is encoded correctly and the service's outbound ranges are allowed in Atlas. |
| Reviewer shortcut reports that accounts have not been seeded | Inspect the service startup logs for “Seed complete”. Check that the seed and service share the same URI. |
| Login succeeds but the next request opens sign-in | Use the public HTTPS origin. Production sessions use Secure cookies. |
| API works but the frontend is missing | Confirm the build ran from the repository root with `npm ci --include=dev && npm run build` and the start command is `npm run seed && npm start`. |

[Return to the project README](../README.md)
