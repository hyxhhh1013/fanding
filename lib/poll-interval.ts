/** 房间轮询间隔（ms），揭晓相关阶段加快 */
export function roomPollInterval(status: string | undefined): number {
  switch (status) {
    case "REVEAL_READY":
    case "REACTIONS":
      return 800;
    case "RESULT_R1":
    case "RESULT_R2":
    case "FALLBACK":
      return 1000;
    default:
      return 2000;
  }
}
