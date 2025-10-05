import { Injectable } from '@angular/core';
import { openDB, IDBPDatabase } from 'idb';
import { Observable, from, of } from 'rxjs';
import { switchMap, catchError } from 'rxjs/operators';

export interface ItemData {
  id: string;
  value: any;
  expiresAt?: Date;
}

@Injectable({ providedIn: 'root' })
export class IndexedDBService {
  private dbPromise: Promise<IDBPDatabase<any>>;

  constructor() {
    this.dbPromise = openDB('DemoDatabase', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('items')) {
          db.createObjectStore('items', { keyPath: 'id' });
        }
      }
    });
  }

  addData(data: ItemData): Observable<void> {
    return from(this.dbPromise.then(db => db.put('items', data))).pipe(
      catchError(() => of(undefined))
    );
  }

  getData(
    id: string,
    httpRequest?: Observable<any>,
    ttlMillis?: number
  ): Observable<ItemData | undefined> {
    if (!httpRequest) {
      return from(this.dbPromise).pipe(
        switchMap(db => from(db.get('items', id))),
        catchError(() => of(undefined))
      );
    }

    return from(this.dbPromise).pipe(
      switchMap(db => from(db.get('items', id))),
      catchError(() => of(undefined)),
      switchMap(item => {
        const now = new Date();
        const isExpired = item?.expiresAt && new Date(item.expiresAt) < now;
        if (item && !isExpired) {
          return of(item);
        }

        if (item && isExpired) {
          return from(this.dbPromise).pipe(
            switchMap(db => from(db.delete('items', id))),
            catchError(() => of(undefined)),
            switchMap(() => this.fetchAndStore(id, httpRequest, ttlMillis))
          );
        }

        return this.fetchAndStore(id, httpRequest, ttlMillis);
      })
    );
  }

  private fetchAndStore(
    id: string,
    httpRequest: Observable<any>,
    ttlMillis?: number
  ): Observable<ItemData> {
    return httpRequest.pipe(
      switchMap(data => {
        const expiresAt = ttlMillis ? new Date(Date.now() + ttlMillis) : undefined;
        const newItem: ItemData = { id, value: data, expiresAt };
        return from(this.dbPromise.then(db => db.put('items', newItem))).pipe(
          catchError(() => of(undefined)),
          switchMap(() => of(newItem))
        );
      })
    );
  }

  getAllData(): Observable<ItemData[]> {
    return from(this.dbPromise).pipe(
      switchMap(db => from(db.getAll('items'))),
      switchMap(items => {
        const now = new Date();
        const valid = items.filter(i => !i.expiresAt || new Date(i.expiresAt) >= now);
        const deletes = items.filter(i => i.expiresAt && new Date(i.expiresAt) < now)
          .map(i => from(this.dbPromise.then(db => db.delete('items', i.id))));
        return from(Promise.all(deletes)).pipe(
          switchMap(() => of(valid))
        );
      }),
      catchError(() => of([]))
    );
  }

  deleteData(id: string): Observable<void> {
    return from(this.dbPromise.then(db => db.delete('items', id))).pipe(
      catchError(() => of(undefined))
    );
  }
}
