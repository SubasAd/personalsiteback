/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

export default {
    async fetch(request, env, ctx) {
        return handleRequest(env, request);
    },
};


async function handleRequest(env, request) {
    // Handle CORS preflight requests
    if (request.method === 'OPTIONS') {
        return new Response(null, {
            headers: {
                'Access-Control-Allow-Origin': 'http://localhost:3000, https://www.subasadhikari.com.np',
                'Access-Control-Allow-Methods': 'POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type',
            },
        })
    }

    // Only allow POST requests
    if (request.method !== 'POST') {
        return new Response('Method not allowed', {
            status: 405,
            headers: {
                'Access-Control-Allow-Origin': 'http://localhost:3000, https://www.subasadhikari.com.np',
                'Content-Type': 'text/plain'
            }
        })
    }

    try {
        // Parse the incoming JSON data
        const data = await request.json()

        // Validate required fields
        if (!data.name || !data.message) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Name and message are required'
            }), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                }
            })
        }

        // Validate at least one contact method
        if (!data.email && !data.phone) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Please provide either email or phone number'
            }), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                }
            })
        }

        // Format the message for Telegram
        const contactInfo = data.phone ? `Phone: ${data.phone}` : `Email: ${data.email}`

        const telegramMessage = `
📧 *New Contact Form Submission - SubasAdhikari.com.np*

*Name:* ${data.name}
*Contact:* ${contactInfo}
*Subject:* ${data.subject || 'Not specified'}

*Message:*
${data.message}

*Time:* ${new Date().toLocaleString()}
    `.trim()

        // Send to Telegram
        const telegramResponse = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chat_id: env.CHAT_ID,
                text: telegramMessage,
                parse_mode: 'Markdown'
            })
        })

        const telegramResult = await telegramResponse.json()

        if (!telegramResponse.ok) {
            throw new Error(telegramResult.description || 'Telegram API error')
        }

        // Success response
        return new Response(JSON.stringify({
            success: true,
            message: 'Message sent successfully'
        }), {
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            status: 200
        })

    } catch (err) {
        console.error('Worker error:', err)

        return new Response(JSON.stringify({
            success: false,
            error: 'Failed to process your message. Please try again later.'
        }), {
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            status: 500
        })
    }
}