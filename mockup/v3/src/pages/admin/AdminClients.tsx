import { useState, type Dispatch, type SetStateAction } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, Pencil, Ban, UserCheck, Eye, RotateCcw, Download, Trash2 } from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { ProfileAvatar } from "../../components/ProfileAvatar";
import { Input, Select, Field } from "../../components/Input";
import { DataTable } from "../../components/DataTable";
import { Modal } from "../../components/Modal";
import { Confirmation } from "../../components/Confirmation";
import { MembershipBadges, MembershipSelector } from "../../components/MembershipSelector";
import { AccountEmailPreviewModal } from "../../components/accounts/AccountEmailPreview";
import { findEmployeeById } from "../../data/employees";
import { cancelPersonalTrainer, getPersonalTrainerInfo } from "../../features/trainer/personalTrainer";
import {
  createAccount,
  findAccountByEmail,
  isEmailRegistered,
  isValidEmail,
  removeAccountByRef,
  syncAccountContact,
  updateAccountStatusByRef,
} from "../../features/accounts/accountsStore";
import {
  buildAccountEmail,
  recordAccountEmail,
  type AccountEmail,
} from "../../features/accounts/accountEmails";
import { getEmployeesState } from "../../features/employees/employeesStore";
import {
  addClient,
  removeClient,
  updateClient,
  useClients,
} from "../../features/clients/clientsStore";
import {
  membershipLabel,
  type MembershipAddonId,
} from "../../features/membership/membershipConfig";
import {
  getClientMembership,
  setMembershipAddons,
  useMemberships,
} from "../../features/membership/membershipStore";
import { useToast } from "../../hooks/useToast";
import { appendAudit } from "../../features/settings/auditLog";
import { downloadFile, toCsv, downloadJson } from "../../utils/download";
import type { Client } from "../../types";

const SEXES: Client["sex"][] = ["Hombre", "Mujer"];

function toISO(dmy: string): string {
  if (!dmy) return "";
  const [d, m, y] = dmy.split("/");
  if (!d || !m || !y) return "";
  return `${y}-${m}-${d}`;
}

function toDMY(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return "";
  return `${d}/${m}/${y}`;
}

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function fmtJoined(date: Date): string {
  return `${date.getDate()} ${MESES[date.getMonth()]} ${date.getFullYear()}`;
}

const JOINED_MONTHS: Record<string, number> = Object.fromEntries(
  MESES.map((month, index) => [month, index])
);

function joinedTime(value: string): number {
  const [day, month, year] = value.split(" ");
  return new Date(Number(year), JOINED_MONTHS[month] ?? 0, Number(day)).getTime();
}

export function AdminClients() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [query, setQuery] = useState("");
  const [trainerFilter, setTrainerFilter] = useState("Todos");
  const list = useClients();
  const [lastEmail, setLastEmail] = useState<AccountEmail | null>(null);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [draft, setDraft] = useState<Client | null>(null);
  const [deactivateClient, setDeactivateClient] = useState<Client | null>(null);
  const [deleteClient, setDeleteClient] = useState<Client | null>(null);
  const [reactivateClient, setReactivateClient] = useState<Client | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newSex, setNewSex] = useState<Client["sex"]>("Hombre");
  const [newBirth, setNewBirth] = useState("");
  const [sort, setSort] = useState("name");
  const memberships = useMemberships();
  const [draftAddons, setDraftAddons] = useState<MembershipAddonId[]>([]);
  const [newAddons, setNewAddons] = useState<MembershipAddonId[]>([]);

  const setDraftField = <K extends keyof Client>(key: K, value: Client[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const toggleAddon = (
    setter: Dispatch<SetStateAction<MembershipAddonId[]>>,
    addon: MembershipAddonId,
    enabled: boolean
  ) => {
    setter((current) =>
      enabled ? [...new Set([...current, addon])] : current.filter((item) => item !== addon)
    );
  };

  const filtered = list
    .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))
    .filter((c) => {
      const info = getPersonalTrainerInfo(c.id);
      if (trainerFilter === "Con entrenador personal") return Boolean(info.trainerId);
      if (trainerFilter === "Sin entrenador personal") return !info.trainerId;
      return true;
    })
    .sort((a, b) => {
      if (sort === "joined") return joinedTime(a.joined) - joinedTime(b.joined);
      return a.name.localeCompare(b.name);
    });

  const resetFilters = () => {
    setQuery("");
    setTrainerFilter("Todos");
    setSort("name");
  };

  const trainerNameOf = (c: Client) => {
    const info = getPersonalTrainerInfo(c.id);
    return info.trainerId ? findEmployeeById(info.trainerId)?.name ?? "" : "";
  };

  const exportCsv = () => {
    const rows: (string | number)[][] = [
      ["Nombre", "Email", "Teléfono", "Tipo de socio", "Entrenador personal", "Alta"],
      ...filtered.map((c) => [
        c.name, c.email, c.phone, membershipLabel(memberships[c.id] ?? []), trainerNameOf(c), c.joined,
      ]),
    ];
    downloadFile("clientes-stadio.csv", toCsv(rows), "text/csv;charset=utf-8");
    notify("Clientes exportados (CSV)");
  };

  const exportJson = () => {
    downloadJson(
      "clientes-stadio.json",
      filtered.map((c) => ({
        nombre: c.name, email: c.email, telefono: c.phone,
        tipoSocio: membershipLabel(memberships[c.id] ?? []),
        entrenadorPersonal: trainerNameOf(c) || null, alta: c.joined,
      }))
    );
    notify("Clientes exportados (JSON)");
  };

  const confirmDeactivate = () => {
    if (deactivateClient) {
      updateClient(deactivateClient.id, { status: "inactive" });
      updateAccountStatusByRef("client", deactivateClient.id, "inactive");
      appendAudit("Clientes", `Cliente ${deactivateClient.name} desactivado.`, deactivateClient.name);
      notify(`${deactivateClient.name} desactivado`);
      setDeactivateClient(null);
    }
  };

  const confirmReactivate = () => {
    if (reactivateClient) {
      updateClient(reactivateClient.id, { status: "active" });
      updateAccountStatusByRef("client", reactivateClient.id, "active");
      appendAudit("Clientes", `Cliente ${reactivateClient.name} reactivado.`, reactivateClient.name);
      notify(`${reactivateClient.name} reactivado`);
      setReactivateClient(null);
    }
  };

  const confirmDelete = () => {
    if (deleteClient) {
      removeClient(deleteClient.id);
      cancelPersonalTrainer(deleteClient.id);
      removeAccountByRef("client", deleteClient.id);
      appendAudit("Clientes", `Cliente ${deleteClient.name} eliminado.`, deleteClient.name);
      notify(`${deleteClient.name} eliminado`, "info");
      setDeleteClient(null);
    }
  };

  const resetCreate = () => {
    setNewName("");
    setNewEmail("");
    setNewPhone("");
    setNewSex("Hombre");
    setNewBirth("");
    setNewAddons([]);
  };

  const createClient = async () => {
    const name = newName.trim();
    const email = newEmail.trim();
    if (!name || !email) {
      notify("Completa nombre y email", "warning");
      return;
    }
    if (!isValidEmail(email)) {
      notify("Introduce un correo electrónico válido", "warning");
      return;
    }
    const normalizedEmail = email.toLowerCase();
    const emailInUse =
      isEmailRegistered(email) ||
      list.some((client) => client.email.toLowerCase() === normalizedEmail) ||
      getEmployeesState().some((employee) => employee.email.toLowerCase() === normalizedEmail);
    if (emailInUse) {
      notify("Ya existe un usuario con ese correo electrónico", "warning");
      return;
    }

    const initials = name.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase() || "?";
    const client: Client = {
      id: `c-${Date.now()}`,
      name,
      email,
      phone: newPhone.trim(),
      initials,
      color: "#111111",
      goal: "Salud general",
      routine: "—",
      frequency: "2 días/semana",
      sex: newSex,
      birthDate: newBirth ? toDMY(newBirth) : "",
      weight: 0,
      targetWeight: 0,
      lastWorkout: "Nunca",
      progress: 0,
      status: "active",
      joined: fmtJoined(new Date()),
    };

    const accountResult = await createAccount({
      email,
      name,
      kind: "client",
      refId: client.id,
    });
    if (!accountResult.ok) {
      notify(accountResult.message, "error");
      return;
    }

    addClient(client);
    setMembershipAddons(client.id, newAddons);
    const mail = buildAccountEmail({
      account: accountResult.account,
      temporaryPassword: accountResult.temporaryPassword,
      portal: "App de socios de STADIO",
    });
    recordAccountEmail(mail);
    setLastEmail(mail);
    setCreateOpen(false);
    resetCreate();
    appendAudit(
      "Clientes",
      `Alta del cliente ${client.name} con tipo de socio ${membershipLabel(newAddons)}. Correo de acceso enviado a ${email}.`,
      client.name
    );
    notify("Cliente creado y correo de acceso enviado", "success");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Clientes</h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">{list.length} registros de ejemplo</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={exportCsv}><Download size={16} /> CSV</Button>
          <Button variant="secondary" onClick={exportJson}><Download size={16} /> JSON</Button>
          <Button onClick={() => setCreateOpen(true)}><Plus size={18} /> NUEVO CLIENTE</Button>
        </div>
      </div>

      <Card>
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="relative lg:col-span-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar..." aria-label="Buscar clientes" className="pl-9" />
            </div>
            <Select
              value={trainerFilter}
              onChange={(e) => setTrainerFilter(e.target.value)}
              aria-label="Filtrar por entrenador personal"
            >
              <option value="Todos">Todos los entrenadores</option>
              <option value="Con entrenador personal">Con entrenador personal</option>
              <option value="Sin entrenador personal">Sin entrenador personal</option>
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="name">Ordenar por nombre</option>
              <option value="joined">Ordenar por alta</option>
            </Select>
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="text-xs text-stadio-gray dark:text-white/40">
              {filtered.length} {filtered.length === 1 ? "cliente" : "clientes"}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stadio-gray-dark hover:text-stadio-red dark:text-white/50"
            >
              <RotateCcw size={13} /> Limpiar filtros
            </button>
          </div>
        </CardBody>

        <DataTable<Client>
          columns={[
            {
              key: "name",
              header: "Nombre",
              render: (c) => (
                <button
                  type="button"
                  onClick={() => navigate(`/admin/clients/${c.id}`)}
                  className="flex items-center gap-3 text-left"
                >
                  <ProfileAvatar kind="client" id={c.id} initials={c.initials} size="sm" />
                  <div>
                    <p className="font-bold text-stadio-black hover:text-stadio-red dark:text-white">{c.name}</p>
                    <p className="text-xs text-stadio-gray">{c.email}</p>
                  </div>
                </button>
              ),
            },
            {
              key: "joined",
              header: "Alta",
              render: (c) => <span className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">{c.joined}</span>,
            },
            {
              key: "membership",
              header: "Tipo de socio",
              render: (c) => <MembershipBadges addons={memberships[c.id] ?? []} />,
            },
            {
              key: "trainer",
              header: "Entrenador personal",
              render: (c) => {
                const info = getPersonalTrainerInfo(c.id);
                const trainer = info.trainerId ? findEmployeeById(info.trainerId) : undefined;
                if (trainer) return <Badge variant="info">{trainer.name}</Badge>;
                return <span className="text-xs text-stadio-gray">—</span>;
              },
            },
            {
              key: "actions",
              header: "Acciones",
              render: (c) => (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => navigate(`/admin/clients/${c.id}`)}
                    className="rounded-lg p-2 text-stadio-gray-dark dark:text-white/60 hover:bg-stadio-gray-light dark:hover:bg-white/10"
                    aria-label="Ver cliente"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => {
                      setEditClient(c);
                      setDraft({ ...c, birthDate: toISO(c.birthDate) });
                      setDraftAddons(getClientMembership(c.id).addons);
                    }}
                    className="rounded-lg p-2 text-stadio-gray-dark dark:text-white/60 hover:bg-stadio-gray-light dark:hover:bg-white/10"
                    aria-label="Editar"
                  >
                    <Pencil size={16} />
                  </button>
                  {c.status === "inactive" ? (
                    <button
                      onClick={() => setReactivateClient(c)}
                      className="rounded-lg p-2 text-stadio-green hover:bg-green-50 dark:hover:bg-green-950/40"
                      aria-label="Reactivar"
                      title="Reactivar"
                    >
                      <UserCheck size={16} />
                    </button>
                  ) : (
                    <button
                      onClick={() => setDeactivateClient(c)}
                      className="rounded-lg p-2 text-stadio-red hover:bg-red-50 dark:hover:bg-red-950/40"
                      aria-label="Desactivar"
                    >
                      <Ban size={16} />
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteClient(c)}
                    className="rounded-lg p-2 text-stadio-red hover:bg-red-50 dark:hover:bg-red-950/40"
                    aria-label="Borrar cliente"
                    title="Borrar cliente"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ),
            },
          ]}
          rows={filtered}
          emptyText="No hay clientes con esos filtros."
        />
      </Card>

      <Modal open={!!editClient} onClose={() => { setEditClient(null); setDraft(null); }} title="Editar cliente">
        {draft && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Field label="Nombre">
                  <Input value={draft.name} onChange={(e) => setDraftField("name", e.target.value)} />
                </Field>
              </div>
              <div className="col-span-2">
                <Field label="Email">
                  <Input type="email" value={draft.email} onChange={(e) => setDraftField("email", e.target.value)} />
                </Field>
              </div>
              <div className="col-span-2">
                <Field label="Teléfono">
                  <Input value={draft.phone} onChange={(e) => setDraftField("phone", e.target.value)} />
                </Field>
              </div>
              <Field label="Sexo">
                <Select value={draft.sex} onChange={(e) => setDraftField("sex", e.target.value as Client["sex"])}>
                  {SEXES.map((s) => <option key={s}>{s}</option>)}
                </Select>
              </Field>
              <Field label="Fecha de nacimiento">
                <Input type="date" value={draft.birthDate} onChange={(e) => setDraftField("birthDate", e.target.value)} />
              </Field>
            </div>
            <div className="space-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
              <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
                Tipo de socio
              </p>
              <MembershipSelector
                addons={draftAddons}
                onToggle={(addon, enabled) => toggleAddon(setDraftAddons, addon, enabled)}
              />
            </div>
            <Button
              className="w-full"
              onClick={() => {
                if (!draft.name.trim()) {
                  notify("El nombre es obligatorio", "warning");
                  return;
                }
                const email = draft.email.trim();
                if (!isValidEmail(email)) {
                  notify("Introduce un correo electrónico válido", "warning");
                  return;
                }
                const normalizedEmail = email.toLowerCase();
                const existingAccount = findAccountByEmail(normalizedEmail);
                const emailInUse =
                  list.some(
                    (client) =>
                      client.id !== draft.id && client.email.toLowerCase() === normalizedEmail
                  ) ||
                  getEmployeesState().some(
                    (employee) => employee.email.toLowerCase() === normalizedEmail
                  ) ||
                  (existingAccount &&
                    !(existingAccount.kind === "client" && existingAccount.refId === draft.id));
                if (emailInUse) {
                  notify("Ya existe un usuario con ese correo electrónico", "warning");
                  return;
                }
                updateClient(draft.id, {
                  ...draft,
                  email,
                  birthDate: toDMY(draft.birthDate),
                });
                syncAccountContact("client", draft.id, { email, name: draft.name });
                setMembershipAddons(draft.id, draftAddons);
                appendAudit(
                  "Clientes",
                  `Actualización de la ficha de ${draft.name}. Tipo de socio: ${membershipLabel(draftAddons)}.`,
                  draft.name
                );
                notify("Cliente actualizado");
                setEditClient(null);
                setDraft(null);
              }}
            >
              GUARDAR CAMBIOS
            </Button>
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); resetCreate(); }} title="Nuevo cliente">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Field label="Nombre">
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nombre completo" />
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Email">
                <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="email@stadio.com" />
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Teléfono">
                <Input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+34..." />
              </Field>
            </div>
            <Field label="Sexo">
              <Select value={newSex} onChange={(e) => setNewSex(e.target.value as Client["sex"])}>
                {SEXES.map((s) => <option key={s}>{s}</option>)}
              </Select>
            </Field>
            <Field label="Fecha de nacimiento">
              <Input type="date" value={newBirth} onChange={(e) => setNewBirth(e.target.value)} />
            </Field>
          </div>
          <div className="space-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
              Tipo de socio
            </p>
            <MembershipSelector
              addons={newAddons}
              onToggle={(addon, enabled) => toggleAddon(setNewAddons, addon, enabled)}
            />
          </div>
          <p className="rounded-xl border border-blue-100 bg-stadio-blue-bg/60 px-3.5 py-2.5 text-xs text-stadio-gray-dark dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-white/60">
            Al crear el cliente se generará su cuenta de acceso y se enviará un correo con las
            credenciales para iniciar sesión en la aplicación.
          </p>
          <Button className="w-full" onClick={() => void createClient()}>CREAR CLIENTE</Button>
        </div>
      </Modal>

      <AccountEmailPreviewModal email={lastEmail} onClose={() => setLastEmail(null)} />

      <Confirmation
        open={!!deactivateClient}
        title="Desactivar cliente"
        message={`¿Seguro que quieres desactivar a ${deactivateClient?.name}? Podrás reactivarlo más adelante.`}
        confirmLabel="Sí, desactivar"
        onConfirm={confirmDeactivate}
        onCancel={() => setDeactivateClient(null)}
        danger
      />

      <Confirmation
        open={!!reactivateClient}
        title="Reactivar cliente"
        message={`¿Seguro que quieres reactivar a ${reactivateClient?.name}?`}
        confirmLabel="Sí, reactivar"
        onConfirm={confirmReactivate}
        onCancel={() => setReactivateClient(null)}
      />

      <Confirmation
        open={!!deleteClient}
        title="Borrar cliente"
        message={`¿Seguro que quieres borrar a ${deleteClient?.name}? Se eliminará de la lista de clientes de esta demo.`}
        confirmLabel="Sí, borrar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteClient(null)}
        danger
      />
    </div>
  );
}