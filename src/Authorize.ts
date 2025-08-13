import {promises as fs} from "fs"
import path from "path"
import process from "process"
import {google} from "googleapis"
import {AuthClient} from "google-auth-library"
import {authenticate} from "@google-cloud/local-auth"

const TOKEN_PATH = path.join(process.cwd(), ".local/token.json")
const CREDENTIALS_PATH = path.join(process.cwd(), ".local/credentials.json")

export async function authorize(scopes: string): Promise<AuthClient> {
    const existingClient = await loadSavedCredentialsIfExist(scopes)
    if (existingClient) {
        return existingClient
    }

    const client = await authenticate({
        scopes: scopes,
        keyfilePath: CREDENTIALS_PATH,
    })
    if (client.credentials) {
        await saveCredentials(client)
    }
    return client
}

async function loadSavedCredentialsIfExist(scopes: string): Promise<AuthClient | null> {
    try {
        const content = await fs.readFile(TOKEN_PATH, "utf-8")
        const credentials = JSON.parse(content)
        if (scopes === credentials.scopes) {
            return google.auth.fromJSON(credentials)
        } else {
            return null
        }
    } catch (err) {
        return null
    }
}

async function saveCredentials(client: AuthClient) {
    const content = await fs.readFile(CREDENTIALS_PATH, "utf-8")
    const keys = JSON.parse(content)
    const key = keys.installed || keys.web
    const payload = JSON.stringify({
        type: "authorized_user",
        client_id: key.client_id,
        client_secret: key.client_secret,
        refresh_token: client.credentials.refresh_token,
        scopes: client.credentials.scope,
    })
    await fs.writeFile(TOKEN_PATH, payload)
}
