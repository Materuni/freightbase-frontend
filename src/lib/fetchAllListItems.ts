import { AxiosResponse } from "axios";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";

type ListPage<T> = { results?: T[]; next?: string | null };

function nextPath(rawNext: string): string {
  if (rawNext.startsWith("http")) {
    const u = new URL(rawNext);
    return `${u.pathname}${u.search}`;
  }
  return rawNext;
}

/** Walk page-number (or cursor) list endpoints until every page is loaded. */
export async function fetchAllListItems<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let url: string | null = path;
  while (url) {
    const response: AxiosResponse<ListPage<T> | T[]> = await api.get(url);
    const body = response.data;
    if (Array.isArray(body)) {
      items.push(...body);
      break;
    }
    items.push(...apiList<T>(body));
    url = body.next ? nextPath(body.next) : null;
  }
  return items;
}
