import { io, type Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '@nodetalk/shared'

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null
let connectPromise: Promise<Socket<ServerToClientEvents, ClientToServerEvents>> | null = null

export function connectSocket(
  token: string,
): Promise<Socket<ServerToClientEvents, ClientToServerEvents>> {
  if (socket?.connected) return Promise.resolve(socket)

  if (connectPromise) return connectPromise

  connectPromise = new Promise((resolve, reject) => {
    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    })

    socket.on('connect', () => {
      connectPromise = null
      resolve(socket!)
    })

    socket.on('connect_error', (err) => {
      connectPromise = null
      reject(err)
    })
  })

  return connectPromise
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners()
    socket.disconnect()
    socket = null
  }
  connectPromise = null
}

export function getSocket() {
  return socket
}
