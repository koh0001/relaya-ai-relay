import type { FastifyRequest, FastifyReply } from "fastify";
import type { AuthStore } from "../store/auth-store.js";

/**
 * 내부망/VPN 접속만 허용하는 미들웨어
 * - 마스터 설정이 완료되기 전까지 외부 접속 차단
 * - 허용: localhost, 사설 IP (10.x.x.x, 192.168.x.x, 172.16-31.x.x)
 */

function isPrivateIP(ip: string): boolean {
  // IPv6 매핑된 IPv4 주소 처리
  const ipv4 = ip.startsWith("::ffff:") ? ip.slice(7) : ip;

  // localhost
  if (ipv4 === "127.0.0.1" || ip === "::1" || ip === "localhost") {
    return true;
  }

  // Private IP ranges
  const parts = ipv4.split(".").map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) {
    return false;
  }

  // 10.0.0.0/8 (Wireguard VPN 등)
  if (parts[0] === 10) {
    return true;
  }

  // 172.16.0.0/12
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) {
    return true;
  }

  // 192.168.0.0/16
  if (parts[0] === 192 && parts[1] === 168) {
    return true;
  }

  return false;
}

export function createInternalOnlyMiddleware(authStore: AuthStore) {
  return async function internalOnly(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    // 마스터 설정이 완료된 경우 모든 접속 허용
    if (authStore.isMasterSetupComplete()) {
      return;
    }

    const ip = request.ip;

    // 내부망/VPN이 아니면 차단
    if (!isPrivateIP(ip)) {
      console.log(`⚠️ 외부 접속 차단 (마스터 설정 미완료): ${ip}`);
      return reply.status(403).send({
        error: "setup_required",
        message: "마스터 계정 설정이 완료되기 전까지 내부망/VPN을 통해서만 접속 가능합니다.",
      });
    }
  };
}
