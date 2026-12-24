import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";

const loadPublicEvents = () => unwrap(api.public.events.get());
export type PublicEvent = Awaited<ReturnType<typeof loadPublicEvents>>["upcoming"][number];

const loadPublicPosts = () => unwrap(api.public.posts.get());
export type PublicPost = Awaited<ReturnType<typeof loadPublicPosts>>[number];

export const usePublicEvents = () => useQuery({ queryKey: ["public", "events"], queryFn: loadPublicEvents });
export const usePublicEvent = (id: string) => useQuery({ queryKey: ["public", "events", id], queryFn: () => unwrap(api.public.events({ id }).get()) });
export const usePublicPosts = () => useQuery({ queryKey: ["public", "posts"], queryFn: loadPublicPosts });
export const usePublicMembers = () => useQuery({ queryKey: ["public", "members"], queryFn: () => unwrap(api.public.members.get()) });
export const usePublicMemos = () => useQuery({ queryKey: ["public", "memos"], queryFn: () => unwrap(api.public.memos.get()) });
