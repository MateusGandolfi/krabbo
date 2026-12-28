import { auth } from "@/lib/auth";

const responder = async (pedido: Request) => (await auth()).handler(pedido);
export { responder as GET, responder as POST };
