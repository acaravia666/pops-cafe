"use client"

import React, { useState, useEffect, useRef } from 'react'
import { Message } from '@/lib/types'
import { postMessage } from '@/lib/api-client'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { SendHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

interface OrderChatProps {
  orderId: string
  initialMessages: Message[]
  token: string
  isStaff: boolean
}

export default function OrderChat({ orderId, initialMessages, token, isStaff }: OrderChatProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Realtime subscription
  useEffect(() => {
    // Make sure we have the initial messages sorted oldest to newest
    setMessages(prev => {
      // Avoid resetting if we already got updates, but just in case
      if (prev.length === 0 && initialMessages.length > 0) return initialMessages
      return prev
    })

    const channelName = `order-messages-${orderId}`
    const subscription = supabase
      .channel(channelName)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `order_id=eq.${orderId}`
      }, (payload) => {
        const newMessage = payload.new as Message
        setMessages(prev => {
          // Avoid duplicate inserts for our own messages (optimistic UI)
          if (prev.some(m => m.id === newMessage.id)) return prev
          // if we had an optimistic message without a real ID (e.g. temp-id), we can replace it,
          // but for now we just filter out any with matching body sent locally in the last exact second
          // Simplest is to append if not exists
          return [...prev, newMessage]
        })
      })
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [orderId, initialMessages])

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputText.trim() || sending) return

    const bodyText = inputText.trim()
    setInputText('')
    setSending(true)

    const sender = isStaff ? 'staff' : 'customer'
    // Optimistic append
    const tempMessage: Message = {
      id: `temp-${Date.now()}`,
      order_id: orderId,
      sender,
      body: bodyText,
      read: false,
      created_at: new Date().toISOString()
    }
    
    setMessages(prev => [...prev, tempMessage])

    try {
      const realMessage = await postMessage(orderId, { sender, body: bodyText }, token)
      setMessages(prev => prev.map(m => m.id === tempMessage.id ? realMessage : m))
    } catch (err) {
      console.error(err)
      // Revert optimistic if error
      setMessages(prev => prev.filter(m => m.id !== tempMessage.id))
      setInputText(bodyText) // restore text
    } finally {
      setSending(false)
    }
  }

  return (
    <Card className="flex flex-col h-[400px] overflow-hidden bg-white/80 backdrop-blur-sm border-transparent sm:border-slate-100">
      <div className="flex-1 overflow-y-auto p-4 flex flex-col space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            Escribe un mensaje si necesitas algo...
          </div>
        ) : (
          messages.map(msg => {
            const isMe = msg.sender === (isStaff ? 'staff' : 'customer')
            
            const renderMessageBody = (text: string, isMe: boolean) => {
              // Now catches http/https, www. and wa.me/ links
              const urlRegex = /((?:https?:\/\/|www\.|wa\.me\/)[^\s]+)/g
              const parts = text.split(urlRegex)
              return parts.map((part, i) => {
                if (part.match(urlRegex)) {
                  // Ensure protocol for link to be valid
                  const hasProtocol = part.toLowerCase().startsWith('http')
                  const href = hasProtocol ? part : `https://${part}`
                  return (
                    <a
                      key={i}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "underline break-all transition-opacity hover:opacity-80 font-medium",
                        isMe ? "text-white" : "text-brand-purple"
                      )}
                    >
                      {part}
                    </a>
                  )
                }
                return part
              })
            }

            return (
              <div 
                key={msg.id} 
                className={cn("flex w-full animate-in fade-in slide-in-from-bottom-2 duration-300", isMe ? "justify-end" : "justify-start")}
              >
                <div 
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed shadow-sm",
                    isMe 
                      ? isStaff 
                        ? "bg-brand-purple text-white rounded-br-sm" 
                        : "bg-brand-coral text-white rounded-br-sm"
                      : isStaff
                        ? "bg-brand-coral/10 text-slate-800 rounded-bl-sm border border-brand-coral/10"
                        : "bg-brand-purple/10 text-slate-800 rounded-bl-sm border border-brand-purple/10"
                  )}
                >
                  {renderMessageBody(msg.body, isMe)}
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t p-3 bg-white">
        <form onSubmit={handleSend} className="flex space-x-2">
          <Input
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder="Escribe un mensaje..."
            className="flex-1 h-10 rounded-full bg-brand-bg px-4"
            disabled={sending}
          />
          <Button 
            type="submit" 
            variant="primary" 
            size="icon" 
            className="h-10 w-10 shrink-0 rounded-full" 
            disabled={!inputText.trim() || sending}
            aria-label="Enviar"
          >
            <SendHorizontal className="h-5 w-5" />
          </Button>
        </form>
      </div>
    </Card>
  )
}
