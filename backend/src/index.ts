import WebSocket,{ WebSocketServer } from "ws";
import { randomUUID, UUID } from "crypto";

const wss = new WebSocketServer({port : 8080})



let rooms: Map<UUID, WebSocket[]> = new Map()

wss.on('connection',(ws)=>{
    ws.on('error',console.error)
    console.log("Connected")
    ws.on('message',(data)=>{
        const message = JSON.parse(data.toString());

        if(message.type=="join"){
            let roomId: UUID | null  = null;
           for(const [key, value] of rooms){
               if(value.length==1){
                   value.push(ws);
                   roomId=key;
                   value[0].send(JSON.stringify({type:"role-offer",roomId }));
                   break;
               }    
           }

           if(roomId==null){
               roomId = randomUUID();
               rooms.set(roomId,[ws]);
           }

           ws.send(JSON.stringify({type:"join-response",roomId}));
          
        }else if(message.type=="create-offer"){
            let roomId : UUID = message.roomId;
            let sockets : WebSocket[] = rooms.get(roomId)??[];
            for(let socket of sockets){
                if(socket!=ws){
                    socket.send(JSON.stringify({type:"create-offer",sdp:message.sdp, roomId}));
                }
            }
        }else if(message.type=="create-answer"){
            let roomId : UUID = message.roomId;
            let sockets : WebSocket[] = rooms.get(roomId)??[];
            for(let socket of sockets){
                if(socket!=ws){
                    socket.send(JSON.stringify({type:"create-answer",sdp:message.sdp}));
                }
            }
        }else if(message.type=="ice-candidate"){
            let roomId : UUID = message.roomId;
            let sockets : WebSocket[] = rooms.get(roomId)??[];
            for(let socket of sockets){
                if(socket!=ws){
                    socket.send(JSON.stringify({type:"ice-candidate",candidate:message.candidate,roomId}));
                }
            }
        }
    })


})