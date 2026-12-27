import { Inject, Injectable } from "@nestjs/common";
import type { RedisClientType } from "redis";

@Injectable()
export class CacheService {
    constructor(
        @Inject("REDIS_CLIENT") private readonly client: RedisClientType
    ) { }
    async set({ key, value, ttl = undefined, NX }: { key: string, value: string, ttl?: number, NX?: boolean }) {
        if (typeof value == "object") value = JSON.stringify(value);
        return await this.client.set(
            key,
            value,
            {
                ...(ttl !== undefined ? { EX: ttl } : {}),
                ...(NX ? { NX: true } : {})
            }
        )
    }
    async get({ key }: { key: string }) {
        let value = await this.client.get(key)
        try {
            return JSON.parse(value as string)
        } catch {
            return value
        }
    }
    async exist({ key }: { key: string }) {
        return await this.client.exists(key)
    }
    async update({ key, value, ttl = undefined }: { key: string, value: string, ttl?: number }) {
        if (!await this.exist({ key })) return false;
        return await this.set({ key, value, ...(ttl === undefined ? {} : { ttl }) })
    }
    async del({ key }: { key: string | string[] }) {
        return await this.client.del(key)
    }
    async keys({ prefix }: { prefix: string }) {
        return await this.client.keys(`${prefix}*`)
    }
    async ttl({ key }: { key: string }) {
        return await this.client.ttl(key)
    }
    async incrBy({ key, value = 1 }: { key: string, value?: number }) {
        return await this.client.incrBy(key, value)
    }
    async expire({ key, ttl }: { key: string, ttl: number }) {
        return await this.client.expire(key, ttl)
    }
    async sAdd({ key, value }: { key: string, value: string }) {
        return await this.client.sAdd(key, value)
    }
    async sRem({ key, value }: { key: string, value: string }) {
        return await this.client.sRem(key, value)
    }
    async sMembers({ key }: { key: string }) {
        return await this.client.sMembers(key)
    }
    async sCard({ key }: { key: string }) {
        return await this.client.sCard(key)
    }
    async consumeToken({ key, value, ttl }: { key: string, value: string, ttl: number }): Promise<boolean> {
        const result = await this.client.set(key, value, {
            EX: ttl,
            NX: true
        })
        return result === "OK"
    }
}