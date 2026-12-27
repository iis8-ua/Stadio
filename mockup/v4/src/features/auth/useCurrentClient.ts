import { useAuth } from "./authContext";
import { useClients } from "../clients/clientsStore";
import { currentClient as demoClient } from "../../data/users";
import type { Client } from "../../types";

/**
 * Cliente de la sesión actual. Si no hay un cliente autenticado (por ejemplo,
 * en los botones de demo o en vistas de administración) devuelve el cliente
 * de demostración.
 */
export function useCurrentClient(): Client {
  const { clientId } = useAuth();
  const clients = useClients();
  return (
    clients.find((client) => client.id === clientId) ??
    clients.find((client) => client.id === demoClient.id) ??
    demoClient
  );
}
