// src/lib/vdo-cipher.ts
export interface VdoCipherConfig {
  apiSecret: string;
  baseUrl?: string;
  debug?: boolean;
}

export interface CreateUploadInput {
  title: string;
  folderId?: string;
}

export interface CreateUploadResponse {
  videoId: string;
  clientPayload: {
    uploadLink: string;
    policy: string;
    key: string;
    'x-amz-signature': string;
    'x-amz-algorithm': string;
    'x-amz-date': string;
    'x-amz-credential': string;
    [key: string]: any;
  };
}

export interface PlaybackOTPResponse {
  otp: string;
  playbackInfo: string;
}

export class VdoCipher {
  private apiSecret: string;
  private baseUrl: string;
  private debug: boolean;

  constructor(config: VdoCipherConfig) {
    this.apiSecret = config.apiSecret;
    this.baseUrl = config.baseUrl ?? "https://dev.vdocipher.com/api";
    this.debug = config.debug ?? false;
  }

  private log(...args: any[]) {
    if (this.debug) console.log("[VdoCipher]", ...args);
  }

  private headers(hasBody: boolean): HeadersInit {
    const h: HeadersInit = {
      Authorization: `Apisecret ${this.apiSecret}`,
      Accept: "application/json",
    };
    if (hasBody) h["Content-Type"] = "application/json";
    return h;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    this.log(`${options.method || "GET"} ${url}`);

    const res = await fetch(url, {
      ...options,
      headers: this.headers(!!options.body && !(options.body instanceof FormData)),
    });

    this.log(`→ ${res.status} ${res.statusText}`);

    const resClone = res.clone();

    if (!res.ok) {
      let message = `VdoCipher API Error ${res.status}`;
      try {
        const err = await resClone.json();
        message += `: ${err.message || JSON.stringify(err)}`;
      } catch {
        const text = await res.text();
        message += `: ${text.substring(0, 500)}`;
      }
      throw new Error(message);
    }

    if (res.status === 204) return {} as T;
    const data = await resClone.json();
    this.log("Success:", JSON.stringify(data).slice(0, 1000));
    return data as T;
  }

  private query(params?: Record<string, any>): string {
    if (!params) return "";
    const filtered = Object.entries(params).filter(
      ([_, v]) => v !== undefined && v !== null && v !== ""
    );
    return filtered.length ? `?${new URLSearchParams(filtered.map(([k, v]) => [k, String(v)]))}` : "";
  }

  async createUpload(input: CreateUploadInput): Promise<CreateUploadResponse> {
    const params: Record<string, string> = { title: input.title };
    if (input.folderId) params.folderId = input.folderId;
    return this.request<CreateUploadResponse>(`/videos${this.query(params)}`, {
      method: "PUT",
    });
  }

  async getPlaybackInfo(videoId: string, ttl = 7200): Promise<PlaybackOTPResponse> {
    return this.request(`/videos/${videoId}/otp`, {
      method: "POST",
      body: JSON.stringify({ ttl }),
    });
  }

  async listVideos(params?: {
    limit?: number;
    page?: number;
    search?: string;
    folderId?: string;
  }) {
    return this.request(`/videos${this.query(params)}`);
  }

  async getVideo(videoId: string) {
    return this.request(`/videos/${videoId}`);
  }

  async updateVideo(videoId: string, data: any) {
    return this.request(`/videos/${videoId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteVideo(videoId: string): Promise<boolean> {
    await this.request(`/videos/${videoId}`, { method: "DELETE" });
    return true;
  }

  async searchVideos(query: string, folderId?: string) {
    return this.listVideos({ search: query, folderId });
  }
}