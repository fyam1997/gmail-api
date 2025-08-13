import {gmail_v1, google} from "googleapis"
import logger from "./logger"
import { authorize } from "./Authorize"
import Gmail = gmail_v1.Gmail

async function main() {
    const client = await authorize(
        "https://www.googleapis.com/auth/gmail.modify",
    )
    const gmail = google.gmail({ version: "v1", auth: client })
    await markAllAsRead(gmail)
}

async function markAllAsRead(gmail: Gmail) {
    const messages = await listUnreadEmails(gmail)
    if (messages.length === 0) {
        logger.info("No unread emails found.")
        return false
    }

    logger.info(`Marking ${messages.length} emails as read`)
    logger.info(`Messages: ${messages.map((msg) => msg.id)}`)
    for (const message of messages) {
        const name = await getDisplay(gmail, message.id!)
        await markAsRead(gmail, message.id!)
        logger.info(`Done ${name}`)
    }
}

async function listUnreadEmails(gmail: Gmail) {
    const res = await gmail.users.messages.list({
        userId: "me",
        q: "label:UNREAD",
        maxResults: 100,
    })
    return res.data.messages ?? []
}

async function markAsRead(gmail: Gmail, id: string) {
    await gmail.users.messages.modify({
        userId: "me",
        id: id,
        requestBody: {
            removeLabelIds: ["UNREAD"],
        },
    })
}

async function getDisplay(gmail: Gmail, id: string) {
    const res = await gmail.users.messages.get({
        userId: "me",
        id: id,
    })
    const message = res.data
    const subject = getParam(message, "Subject")
    const from = getParam(message, "From")
    const date = getParam(message, "Date")
    return `[${subject}] from ${from} on ${date}`
}

function getParam(message: gmail_v1.Schema$Message, key: string) {
    const headers = message.payload?.headers ?? []
    return headers.find((h) => h.name === key)?.value
}

main().catch(console.error)
