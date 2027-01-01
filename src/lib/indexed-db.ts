export type Avatar = "male" | "female";
export type Kind = "habit" | "task";
export type Routine = { id: number; title: string; kind: Kind };
export type Checkin = { routineId: number; date: string; completed: boolean };
export type Dashboard = {
  profile: { avatar: Avatar | null };
  routines: Routine[];
  checkins: Checkin[];
};

type ProfileRecord = { id: number; avatar: Avatar | null };

const DATABASE_NAME = "daily-zen";
const DATABASE_VERSION = 1;
const DEFAULT_ROUTINES: Omit<Routine, "id">[] = [
  { title: "Өглөөний сунгалт", kind: "habit" },
  { title: "10 минут ном унших", kind: "habit" },
  { title: "Усаа уух", kind: "habit" },
  { title: "Өдрийн ажлаа төлөвлөх", kind: "task" },
];

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Энэ хөтөч IndexedDB дэмжихгүй байна."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("profile")) {
        database.createObjectStore("profile", { keyPath: "id" }).put({
          id: 1,
          avatar: null,
        } satisfies ProfileRecord);
      }

      if (!database.objectStoreNames.contains("routines")) {
        const routines = database.createObjectStore("routines", {
          keyPath: "id",
          autoIncrement: true,
        });
        DEFAULT_ROUTINES.forEach((routine) => routines.add(routine));
      }

      if (!database.objectStoreNames.contains("checkins")) {
        database.createObjectStore("checkins", {
          keyPath: ["routineId", "date"],
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Өгөгдлийн сан нээгдсэнгүй."));
    request.onblocked = () =>
      reject(new Error("Өгөгдлийн сангийн шинэчлэл хүлээгдэж байна."));
  });
}

function runRequest<T>(
  stores: string | string[],
  mode: IDBTransactionMode,
  createRequest: (transaction: IDBTransaction) => IDBRequest<T>,
): Promise<T> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(stores, mode);
        const request = createRequest(transaction);

        transaction.oncomplete = () => {
          database.close();
          resolve(request.result);
        };
        transaction.onerror = () => {
          database.close();
          reject(
            transaction.error ??
              request.error ??
              new Error("Өгөгдлийн сангийн үйлдэл амжилтгүй боллоо."),
          );
        };
        transaction.onabort = () => {
          database.close();
          reject(
            transaction.error ??
              request.error ??
              new Error("Өгөгдлийн сангийн үйлдэл цуцлагдлаа."),
          );
        };
      }),
  );
}

export async function getDashboard(
  start: string,
  end: string,
): Promise<Dashboard> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      ["profile", "routines", "checkins"],
      "readonly",
    );
    const profileRequest = transaction.objectStore("profile").get(1);
    const routinesRequest = transaction.objectStore("routines").getAll();
    const checkinsRequest = transaction.objectStore("checkins").getAll();

    transaction.oncomplete = () => {
      database.close();
      const profile = profileRequest.result as ProfileRecord | undefined;
      const checkins = checkinsRequest.result as Checkin[];
      resolve({
        profile: { avatar: profile?.avatar ?? null },
        routines: routinesRequest.result as Routine[],
        checkins: checkins.filter((item) => item.date >= start && item.date <= end),
      });
    };
    transaction.onerror = () => {
      database.close();
      reject(
        transaction.error ?? new Error("Өгөгдөл уншиж чадсангүй."),
      );
    };
    transaction.onabort = () => {
      database.close();
      reject(
        transaction.error ?? new Error("Өгөгдөл унших үйлдэл цуцлагдлаа."),
      );
    };
  });
}

export function saveAvatar(avatar: Avatar): Promise<IDBValidKey> {
  return runRequest("profile", "readwrite", (transaction) =>
    transaction.objectStore("profile").put({ id: 1, avatar } satisfies ProfileRecord),
  );
}

export async function addRoutine(title: string, kind: Kind): Promise<number> {
  const normalizedTitle = title.trim();
  if (!normalizedTitle || normalizedTitle.length > 80) {
    throw new Error("Нэрээ оруулж, 80 тэмдэгтээс хэтрүүлэхгүй байна уу.");
  }

  const id = await runRequest("routines", "readwrite", (transaction) =>
    transaction.objectStore("routines").add({
      title: normalizedTitle,
      kind,
    }),
  );
  return Number(id);
}

export async function deleteRoutine(id: number): Promise<void> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      ["routines", "checkins"],
      "readwrite",
    );
    transaction.objectStore("routines").delete(id);

    const checkins = transaction.objectStore("checkins");
    const request = checkins.getAll();
    request.onsuccess = () => {
      (request.result as Checkin[])
        .filter((item) => item.routineId === id)
        .forEach((item) => checkins.delete([id, item.date]));
    };

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Жагсаалтаас устгаж чадсангүй."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("Устгах үйлдэл цуцлагдлаа."));
    };
  });
}

export function saveCheckin(checkin: Checkin): Promise<IDBValidKey> {
  return runRequest("checkins", "readwrite", (transaction) =>
    transaction.objectStore("checkins").put(checkin),
  );
}
