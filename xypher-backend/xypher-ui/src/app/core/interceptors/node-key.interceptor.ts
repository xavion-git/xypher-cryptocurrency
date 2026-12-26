import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NodeKeyService } from '../services/node-key.service';

/** Adds the key to requests that change the node, and only ever sends it to our own node. */
@Injectable()
export class NodeKeyInterceptor implements HttpInterceptor {
  private nodeKey = inject(NodeKeyService);

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const key = this.nodeKey.key();
    const writes = req.method !== 'GET' && req.url.startsWith(environment.apiUrl + '/');
    if (!writes || !key) return next.handle(req);
    return next.handle(req.clone({ setHeaders: { Authorization: `Bearer ${key}` } })).pipe(
      // The node restarted with a new key, so ask for it again.
      tap({ error: (err: HttpErrorResponse) => { if (err.status === 401) this.nodeKey.clear(); } })
    );
  }
}
