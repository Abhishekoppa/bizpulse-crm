import type {
  AuthProvider,
  BaseRecord,
  CrudFilter,
  CrudFilters,
  CrudSort,
  DataProvider,
  LiveEvent,
  LiveProvider,
} from "@refinedev/core";

import { createSeedData, type MockDB } from "./seed";

const STORAGE_KEY = "crm_mock_db_v1";

type Subscriber = {
  id: number;
  channel: string;
  callback: (event: LiveEvent) => void;
};

let subscriberSeq = 1;
const subscribers: Subscriber[] = [];

const emitLiveEvent = (
  resource: string,
  type: LiveEvent["type"],
  ids: (string | number)[],
) => {
  const event: LiveEvent = {
    channel: `resources/${resource}`,
    type,
    payload: { ids },
    date: new Date(),
  };

  subscribers.forEach((sub) => {
    if (sub.channel === "*" || sub.channel === event.channel) {
      sub.callback(event);
    }
  });
};

const loadDB = (): MockDB => {
  if (typeof window === "undefined") {
    return createSeedData();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as MockDB;
    }
  } catch {
    // ignore storage read errors and re-seed
  }

  const seeded = createSeedData();
  saveDB(seeded);
  return seeded;
};

const saveDB = (db: MockDB) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
};

const getByPath = (obj: Record<string, unknown>, path: string): unknown => {
  return path.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object") {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
};

const matchFilter = (item: Record<string, unknown>, filter: CrudFilter): boolean => {
  if (filter.operator === "or") {
    return filter.value.some((f) => matchFilter(item, f));
  }
  if (filter.operator === "and") {
    return filter.value.every((f) => matchFilter(item, f));
  }
  if (!("field" in filter)) {
    return true;
  }

  const { field, operator, value } = filter;
  if (value === undefined || value === null || value === "") {
    return true;
  }

  const target = getByPath(item, field);

  switch (operator) {
    case "eq":
      return String(target ?? "") === String(value);
    case "ne":
      return String(target ?? "") !== String(value);
    case "contains":
    case "containss":
      return String(target ?? "")
        .toLowerCase()
        .includes(String(value).toLowerCase());
    case "in":
      if (!Array.isArray(value) || value.length === 0) return true;
      return value.map(String).includes(String(target ?? ""));
    case "nin":
      if (!Array.isArray(value) || value.length === 0) return true;
      return !value.map(String).includes(String(target ?? ""));
    case "gte":
      if (typeof target === "string" && typeof value === "string") {
        const targetMs = Date.parse(target);
        const valueMs = Date.parse(value);
        if (!Number.isNaN(targetMs) && !Number.isNaN(valueMs)) {
          return targetMs >= valueMs;
        }
        return target >= value;
      }
      return Number(target) >= Number(value);
    case "lte":
      return Number(target) <= Number(value);
    case "gt":
      return Number(target) > Number(value);
    case "lt":
      return Number(target) < Number(value);
    default:
      return true;
  }
};

const applyFilters = <T extends Record<string, unknown>>(
  items: T[],
  filters?: CrudFilters,
): T[] => {
  if (!filters?.length) return items;
  return items.filter((item) => filters.every((f) => matchFilter(item, f)));
};

const applySorters = <T extends Record<string, unknown>>(
  items: T[],
  sorters?: CrudSort[],
): T[] => {
  if (!sorters?.length) return items;
  const copy = [...items];
  copy.sort((a, b) => {
    for (const sorter of sorters) {
      const av = getByPath(a, sorter.field);
      const bv = getByPath(b, sorter.field);
      if (av === bv) continue;
      if (av == null) return 1;
      if (bv == null) return -1;

      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));

      if (cmp !== 0) {
        return sorter.order === "asc" ? cmp : -cmp;
      }
    }
    return 0;
  });
  return copy;
};

const getCollection = (db: MockDB, resource: string): BaseRecord[] => {
  const key = resource as keyof MockDB;
  return (db[key] as unknown as BaseRecord[]) ?? [];
};

const nextId = (items: BaseRecord[]): string => {
  const max = items.reduce((acc, item) => {
    const n = Number(item.id);
    return Number.isFinite(n) && n > acc ? n : acc;
  }, 0);
  return String(max + 1);
};

const normalizeUserIds = (raw: unknown): string[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (typeof entry === "string" || typeof entry === "number") {
        return String(entry);
      }
      if (entry && typeof entry === "object" && "value" in entry) {
        return String((entry as { value: unknown }).value);
      }
      return null;
    })
    .filter((id): id is string => id !== null);
};

export const mockDataProvider: DataProvider = {
  getApiUrl: () => "mock://local-crm",

  getList: async ({ resource, pagination, filters, sorters }) => {
    const db = loadDB();
    let items = [...getCollection(db, resource)] as Record<string, unknown>[];

    items = applyFilters(items, filters);
    items = applySorters(items, sorters);

    const total = items.length;

    if (pagination?.mode !== "off") {
      const current = pagination?.currentPage ?? 1;
      const pageSize = pagination?.pageSize ?? 12;
      const start = (current - 1) * pageSize;
      items = items.slice(start, start + pageSize);
    }

    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: items as any,
      total,
    };
  },

  getOne: async ({ resource, id }) => {
    const db = loadDB();
    const items = getCollection(db, resource);
    const found = items.find((item) => String(item.id) === String(id));

    if (!found) {
      throw new Error(`Record ${id} not found in ${resource}`);
    }

    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: found as any,
    };
  },

  getMany: async ({ resource, ids }) => {
    const db = loadDB();
    const items = getCollection(db, resource);
    const idSet = new Set(ids.map(String));
    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: items.filter((item) => idSet.has(String(item.id))) as any,
    };
  },

  create: async ({ resource, variables }) => {
    const db = loadDB();
    const collection = getCollection(db, resource);
    const id = nextId(collection);
    const nowIso = new Date().toISOString();
    const input = (variables ?? {}) as Record<string, unknown>;

    let record: Record<string, unknown> = {
      ...input,
      id,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (resource === "companies") {
      const owner =
        db.users.find((u) => u.id === String(input.salesOwnerId ?? "")) ??
        db.users[0];
      record = {
        ...record,
        avatarUrl: null,
        totalRevenue: Number(input.totalRevenue ?? 0),
        industry: input.industry ?? "TECHNOLOGY",
        companySize: input.companySize ?? "MEDIUM",
        businessType: input.businessType ?? "B2B",
        country: input.country ?? "United States",
        website: input.website ?? "",
        salesOwnerId: owner.id,
        salesOwner: { id: owner.id, name: owner.name, avatarUrl: owner.avatarUrl },
        dealsAggregate: [{ sum: { value: Number(input.totalRevenue ?? 0) } }],
      };
    }

    if (resource === "tasks") {
      const stageId =
        input.stageId === undefined || input.stageId === null || input.stageId === ""
          ? null
          : String(input.stageId);
      const stage = stageId
        ? db.taskStages.find((s) => s.id === stageId) ?? null
        : null;
      const userIds = normalizeUserIds(input.userIds);
      const users = db.users
        .filter((u) => userIds.includes(u.id))
        .map((u) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl }));

      record = {
        ...record,
        title: String(input.title ?? "Untitled task"),
        description: (input.description as string | null) ?? null,
        dueDate: (input.dueDate as string | null) ?? null,
        completed: Boolean(input.completed ?? false),
        stageId,
        stage: stage ? { id: stage.id, title: stage.title } : null,
        users,
        checklist: Array.isArray(input.checklist) ? input.checklist : [],
      };
    }

    collection.unshift(record as BaseRecord);
    saveDB(db);
    emitLiveEvent(resource, "created", [id]);

    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: record as any,
    };
  },

  update: async ({ resource, id, variables }) => {
    const db = loadDB();
    const collection = getCollection(db, resource);
    const index = collection.findIndex((item) => String(item.id) === String(id));

    if (index === -1) {
      throw new Error(`Record ${id} not found in ${resource}`);
    }

    const existing = collection[index] as Record<string, unknown>;
    const input = (variables ?? {}) as Record<string, unknown>;
    const updated: Record<string, unknown> = {
      ...existing,
      ...input,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };

    if (resource === "companies") {
      if ("salesOwnerId" in input && input.salesOwnerId) {
        const owner = db.users.find((u) => u.id === String(input.salesOwnerId));
        if (owner) {
          updated.salesOwner = {
            id: owner.id,
            name: owner.name,
            avatarUrl: owner.avatarUrl,
          };
        }
      }
      if ("totalRevenue" in input) {
        updated.totalRevenue = Number(input.totalRevenue ?? 0);
        updated.dealsAggregate = [
          { sum: { value: Number(input.totalRevenue ?? 0) } },
        ];
      }
    }

    if (resource === "tasks") {
      if ("stageId" in input) {
        const stageId =
          input.stageId === undefined || input.stageId === null || input.stageId === ""
            ? null
            : String(input.stageId);
        const stage = stageId
          ? db.taskStages.find((s) => s.id === stageId) ?? null
          : null;
        updated.stageId = stageId;
        updated.stage = stage ? { id: stage.id, title: stage.title } : null;
      }
      if ("userIds" in input) {
        const userIds = normalizeUserIds(input.userIds);
        updated.users = db.users
          .filter((u) => userIds.includes(u.id))
          .map((u) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl }));
      }
    }

    collection[index] = updated as BaseRecord;
    saveDB(db);
    emitLiveEvent(resource, "updated", [id]);

    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: updated as any,
    };
  },

  deleteOne: async ({ resource, id }) => {
    const db = loadDB();
    const collection = getCollection(db, resource);
    const index = collection.findIndex((item) => String(item.id) === String(id));

    if (index === -1) {
      throw new Error(`Record ${id} not found in ${resource}`);
    }

    const [removed] = collection.splice(index, 1);
    saveDB(db);
    emitLiveEvent(resource, "deleted", [id]);

    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: removed as any,
    };
  },

  custom: async ({ meta }) => {
    const db = loadDB();
    const querySource =
      typeof meta?.rawQuery === "string"
        ? meta.rawQuery
        : meta?.gqlQuery?.loc?.source?.body ?? "";
    const operationName =
      meta?.gqlQuery?.definitions?.[0]?.kind === "OperationDefinition"
        ? meta.gqlQuery.definitions[0].name?.value ?? ""
        : "";

    if (
      querySource.includes("DashboardTotalCounts") ||
      operationName === "DashboardTotalCounts"
    ) {
      return {
        data: {
          companies: { totalCount: db.companies.length },
          contacts: { totalCount: db.contacts.length },
          deals: { totalCount: db.deals.length },
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;
    }

    if (querySource.includes("query Me") || operationName === "Me") {
      return {
        data: { me: db.users[0] },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;
    }

    return {
      data: {},
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any;
  },
};

export const mockLiveProvider: LiveProvider = {
  subscribe: ({ channel, callback }) => {
    const id = subscriberSeq++;
    subscribers.push({ id, channel, callback });
    return { id };
  },
  unsubscribe: (subscription) => {
    const subId = (subscription as { id?: number })?.id;
    const idx = subscribers.findIndex((s) => s.id === subId);
    if (idx !== -1) {
      subscribers.splice(idx, 1);
    }
  },
  publish: (event) => {
    subscribers.forEach((sub) => {
      if (sub.channel === "*" || sub.channel === event.channel) {
        sub.callback(event);
      }
    });
  },
};

export const mockAuthProvider: AuthProvider = {
  login: async () => ({
    success: true,
    redirectTo: "/",
  }),
  logout: async () => ({
    success: true,
    redirectTo: "/",
  }),
  onError: async (error) => ({ error }),
  check: async () => ({
    authenticated: true,
    redirectTo: "/",
  }),
  getIdentity: async () => {
    const db = loadDB();
    return db.users[0];
  },
};
