import {gmail_v1, google} from "googleapis"
import logger from "./logger"
import { authorize } from "./Authorize"
import Gmail = gmail_v1.Gmail

const MAX_RESULT = 500

async function main() {
    const client = await authorize(
        "https://www.googleapis.com/auth/gmail.modify",
    )
    const gmail = google.gmail({ version: "v1", auth: client })
    await markAllAsRead(gmail)
}

async function markAllAsRead(gmail: Gmail) {
    let page = ""
    let count = 0
    while (count++ < 20) {
        const taskNumber = count
        const msgList = await listUnreadEmails(gmail, page)
        page = msgList.nextPage
        const ids = msgList.messages.map((msg) => msg.id!)
        logger.info(
            `Task ${taskNumber}, Marking ${msgList.messages.length} emails as read, Messages: ${ids}`,
        )

        if (msgList.messages.length == 0) {
            logger.info("No unread emails found.")
            break
        }

        new Promise(async () => {
            await markAsReadBatch(gmail, ids)
            logger.info(`Task ${taskNumber} Done`)
        }).catch(console.error)
    }
}

async function listUnreadEmails(
    gmail: Gmail,
    page: string,
): Promise<{
    nextPage: string
    messages: gmail_v1.Schema$Message[]
}> {
    const res = await gmail.users.messages.list({
        userId: "me",
        q: "label:UNREAD",
        maxResults: MAX_RESULT,
        pageToken: page,
    })
    return {
        nextPage: res.data.nextPageToken ?? "",
        messages: res.data.messages ?? [],
    }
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

async function markAsReadBatch(gmail: Gmail, ids: string[]) {
    await gmail.users.messages.batchModify({
        userId: "me",
        requestBody: {
            ids,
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
