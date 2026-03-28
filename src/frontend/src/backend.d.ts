import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Time = bigint;
export type MessageId = bigint;
export interface Message {
    id: MessageId;
    content: string;
    role: Role;
    writingMode?: WritingMode;
    timestamp: Time;
}
export interface Conversation {
    id: ConversationId;
    title: string;
    messages: Array<Message>;
    createdAt: Time;
    lastMessage?: string;
    updatedAt: Time;
}
export type ConversationId = bigint;
export enum Role {
    user = "user",
    assistant = "assistant"
}
export enum WritingMode {
    fixGrammar = "fixGrammar",
    translate = "translate",
    summarize = "summarize",
    toneAdjust = "toneAdjust",
    improve = "improve"
}
export interface backendInterface {
    addMessageToConversation(conversationId: ConversationId, role: Role, content: string, writingMode: WritingMode | null): Promise<MessageId>;
    createConversation(title: string): Promise<ConversationId>;
    deleteConversation(id: ConversationId): Promise<void>;
    getConversation(id: ConversationId): Promise<Conversation>;
    listConversations(): Promise<Array<Conversation>>;
    updateConversationTitle(id: ConversationId, title: string): Promise<void>;
}
