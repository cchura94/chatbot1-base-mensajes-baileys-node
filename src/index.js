const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, delay } = require("baileys")
const QRCode = require("qrcode");

// express
const express = require("express");

const app = express();

app.get("/", (req, res) => {
    if(lecturaQR){
        return res.send(`<img src="${lecturaQR}">`)
    }else{
        return res.send('Qr no disponible, ¿Ya estás autenticado?');
    }
});

// 
app.listen(3000, () => {
    console.log("Servicor iniciado en http://127.0.0.1:3000");
})

// express

let lecturaQR=null;

async function conectarConWhatsapp(){

    // conectar con whatsapp + (auth)
    const { state, saveCreds } = await useMultiFileAuthState("auth_info_baileys");

    const sock = makeWASocket({
        auth: state,
        markOnlineOnConnect: false
    });

    sock.ev.on("creds.update", saveCreds);

    // conexion + qr
    sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if(connection === 'close'){
            const puedeConectarse = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if(puedeConectarse){
                conectarConWhatsapp()
            }
        }else if(connection === 'open'){
            console.log("CONEXION ABIERTA");
        }

        if(qr){
            lecturaQR = await QRCode.toDataURL(qr);
            console.log(await QRCode.toString(qr, {type: 'terminal', small: true}));
        }
    });

    // Recibir y enviar mensajes
    // reciben mensajes salientes y entrantes
    sock.ev.on("messages.upsert", async (event) => {
        // console.log(event);
        for (const m of event.messages) {
            console.log(m);
            const id = m.key.remoteJid;

            if(event.type != 'notify' || m.key.fromMe || id.includes("@g.us") || id.includes("@broadcast")){
                return true;
            }

            const mensaje = m.message.conversation || m.message?.extendedTextMessage?.text;
            const nombre = m.pushName;

            // Leer mensajes;
            await sock.readMessages([m.key]);
            
            // Escribiendo
            await delay(100);
            // await sock.sendPresenceUpdate("recording", id);
            // await delay(500);
            await sock.sendPresenceUpdate("composing", id);
            await delay(100);
            
            if(["Menu", "MENU", "Menú", "menu"].includes(mensaje)){

                await sock.sendMessage(id, { text: `*Hola* ${nombre} 👋 Bienvenid@ a *miBot* 🌟. Selecciona una opción:\n- 👉 *A* Mensaje de Texto\n- 👉 *B*: Respuesta de Mensaje\n- 👉 *C*: Mención\n- 👉 *D:* Ubicación\n- 👉 *E:* Encuesta\n- 👉 *F:* Contacto\n- 👉 *G:* Reacción\n- 👉 *H:* Links\n- 👉 *I:* Imágenes\n- 👉 *J:* Videos\n- 👉 *K:* Documentos\n- 👉 *L:* Audios\n\n> *Indicanos una opción*` });
            }else if(['A', 'a'].includes(mensaje)){
                await sock.sendMessage(id, {text: 'Hola Mundo, soy un bot'});
            }else if(['B', 'b'].includes(mensaje)){
                // respuesta de mensajes
                await sock.sendMessage(id, {text: 'Respondiendo a su mensaje.'}, {quoted: m});
            }else if(['C', 'c'].includes(mensaje)){
                // Mención
                await sock.sendMessage(id, {text: 'Hola, @59173277937 ese es un mensaje de tipo mención.',mentions: ['59173277937@s.whatsapp.net']});
            }else if(['D', 'd'].includes(mensaje)){
                // ubicación
                await sock.sendMessage(id, {location: {
                    degreesLatitude: 24.121231,
                    degreesLongitude: 55.1121221,
                    address: 'Av. 123 Zona. ABC. Calle 1 (CENTRO)'
                }});
            }else if(['E', 'e'].includes(mensaje)){
                // respuesta de mensajes
                await sock.sendMessage(id, {poll: {
                    name: 'Mi Encuesta (¿Cual prefieres?)',
                    values: ['Javascript?', 'Typescript?',],
                    selectableCount: 1,
                    toAnnouncementGroup: false // or true
                }});
            }else if(['F', 'f'].includes(mensaje)){

                const vcard = 'BEGIN:VCARD\n' // metadata of the contact card
                            + 'VERSION:3.0\n' 
                            + 'FN:Cristian\n' // full name
                            + 'ORG:Blumbit;\n' // the organization of the contact
                            + 'TEL;type=CELL;type=VOICE;waid=59173277937:+59173277937\n' // WhatsApp ID + phone number
                            + 'END:VCARD'

                // respuesta de mensajes
                await sock.sendMessage(id, {
                    contacts: { 
                        displayName: 'Cristian CH', 
                        contacts: [{ vcard }] 
                    }
                });
            }else if(['G', 'g'].includes(mensaje)){
                // respuesta de mensajes
                await sock.sendMessage(id, {
                    react: {
                        text: '💖', // use an empty string to remove the reaction
                        key: m.key
                    }
                });
            }else if(['H', 'h'].includes(mensaje)){
                // respuesta de mensajes
                await sock.sendMessage(id, {text: "https://github.com/cchura94"});
            }else if(['I', 'i'].includes(mensaje)){
                // respuesta de mensajes
                await sock.sendMessage(id, {
                    image: {
                        url: 'https://blumbitvirtual.edtics.com/pluginfile.php/5814/course/overviewfiles/Post%20N8N%20%281%29.png'
                    }
                });

                await sock.sendMessage(id, {
                    image: {
                        url: 'https://blumbitvirtual.edtics.com/pluginfile.php/5814/course/overviewfiles/Post%20N8N%20%281%29.png'
                    },
                    caption: `Participa del curso n8n, este *18 de octubre*. automatización y agentes de inteligencia artificial.`
                });

                await sock.sendMessage(id, {
                    image: {
                        url: './Media/mi-imagen.jpg'
                    }
                });
            }else if(['J', 'j'].includes(mensaje)){
                // respuesta de mensajes
                await sock.sendMessage(id, {
                    video: {url: './Media/mi-video.mp4'}
                });

                await sock.sendMessage(id, {
                    video: {url: './Media/mi-video.mp4'},
                    caption: 'Este es la descripción del video'
                });

                await sock.sendMessage(id, {
                    video: {url: './Media/mi-video.mp4'}, ptv: true
                });

                await sock.sendMessage(id, {
                    video: {url: './Media/mi-video.mp4'},
                    gifPlayback: true
                });
            }else if(['k', 'K'].includes(mensaje)){
                await sock.sendMessage(id, { document: {url: 'https://blumbit.iivot.com/uploads/1758556938804-827644277-Temario%20N8N%20(1).pdf'}, fileName: 'mi temario'})
            }
            else{
                await sock.sendMessage(id, {text: `Escribe su mensaje o envíe la palabra (Menu)`})
            }

        }
    });
}

conectarConWhatsapp()