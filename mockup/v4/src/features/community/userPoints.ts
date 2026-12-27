import {
  CURRENT_USER_ID,
  addCommunityPoints,
  getPointMovements,
  usePointMovements,
} from "./communityStore";

/** Puntos fijos que otorga cada entrenamiento finalizado. */
export const WORKOUT_POINTS = 50;

/** Puntos acumulados del cliente, calculados desde su historial de movimientos. */
export function getUserPoints(): number {
  return getPointMovements()
    .filter((movement) => movement.userId === CURRENT_USER_ID)
    .reduce((total, movement) => total + movement.points, 0);
}

export function addUserPoints(amount: number): void {
  addCommunityPoints(CURRENT_USER_ID, amount, "Entrenamiento finalizado");
}

/** Puntos del cliente (reactivo). Alimenta la barra de nivel del perfil. */
export function useUserPoints(): number {
  usePointMovements();
  return getUserPoints();
}
