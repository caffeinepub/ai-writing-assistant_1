import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type Conversation, Role, WritingMode } from "../backend.d";
import { useActor } from "./useActor";

export function useListConversations() {
  const { actor, isFetching } = useActor();
  return useQuery<Conversation[]>({
    queryKey: ["conversations"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.listConversations();
      return result.sort((a, b) => Number(b.updatedAt - a.updatedAt));
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetConversation(id: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery<Conversation>({
    queryKey: ["conversation", id?.toString()],
    queryFn: async () => {
      if (!actor || id === null) throw new Error("No actor or id");
      return actor.getConversation(id);
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useCreateConversation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (title: string) => {
      if (!actor) throw new Error("No actor");
      return actor.createConversation(title);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useDeleteConversation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteConversation(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useAddMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conversationId,
      role,
      content,
      writingMode,
    }: {
      conversationId: bigint;
      role: Role;
      content: string;
      writingMode: WritingMode | null;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.addMessageToConversation(
        conversationId,
        role,
        content,
        writingMode,
      );
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["conversation", vars.conversationId.toString()],
      });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useUpdateTitle() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, title }: { id: bigint; title: string }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateConversationTitle(id, title);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export { Role, WritingMode };
