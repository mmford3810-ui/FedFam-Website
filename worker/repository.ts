import { database, HttpError, type Env, type Order } from "./types";
export async function getOrder(env: Env, id: string) {
  return database(env)
    .prepare("SELECT * FROM orders WHERE id=?")
    .bind(id)
    .first<Order>();
}
export async function releaseReservation(env: Env, id: string, status: string) {
  const db = database(env),
    now = Math.floor(Date.now() / 1000);
  await db.batch([
    db
      .prepare(
        "UPDATE products SET stock=stock+COALESCE((SELECT quantity FROM orders WHERE id=? AND kind='pin' AND reserved=1 AND status='awaiting_payment'),0) WHERE id='pin'",
      )
      .bind(id),
    db
      .prepare(
        "UPDATE orders SET reserved=0,status=?,updated_at=? WHERE id=? AND status='awaiting_payment'",
      )
      .bind(status, now, id),
  ]);
}
export async function reserveOrder(
  env: Env,
  order: Pick<
    Order,
    | "id"
    | "request_key"
    | "kind"
    | "quantity"
    | "amount_cents"
    | "frequency"
    | "customer_email"
  >,
) {
  const db = database(env),
    now = Math.floor(Date.now() / 1000);
  const insert =
    "INSERT INTO orders(id,request_key,kind,quantity,amount_cents,currency,frequency,customer_email,reserved,created_at,updated_at,expires_at) ";
  if (order.kind === "pin") {
    const result = await db.batch([
      db
        .prepare(
          "UPDATE products SET stock=stock-? WHERE id='pin' AND active=1 AND stock>=?",
        )
        .bind(order.quantity, order.quantity),
      db
        .prepare(
          insert + "SELECT ?,?,?,?,?, 'usd',?,?,1,?,?,? WHERE changes()=1",
        )
        .bind(
          order.id,
          order.request_key,
          order.kind,
          order.quantity,
          order.amount_cents,
          order.frequency,
          order.customer_email,
          now,
          now,
          now + 1860,
        ),
    ]);
    if (!result[1].meta.changes)
      throw new HttpError(409, "There is not enough stock for that quantity.");
  } else {
    await db
      .prepare(insert + "VALUES(?,?,?,?,?,'usd',?,?,0,?,?,?)")
      .bind(
        order.id,
        order.request_key,
        order.kind,
        1,
        order.amount_cents,
        order.frequency,
        order.customer_email,
        now,
        now,
        now + 1860,
      )
      .run();
  }
}
