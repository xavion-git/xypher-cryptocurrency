import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, from } from 'rxjs';
import { DEMO } from '../demo/demo';

/** Answers every API request in the browser when there is no node. Does nothing otherwise. */
@Injectable()
export class DemoInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return DEMO ? from(this.answer(req)) : next.handle(req);
  }

  private async answer(req: HttpRequest<unknown>): Promise<HttpEvent<unknown>> {
    const node = await import('../demo/demo-node');
    try {
      return new HttpResponse({ status: 200, body: await node.answer(req.method, req.url, req.body) });
    } catch (e) {
      const status = e instanceof node.DemoError ? e.status : 500;
      throw new HttpErrorResponse({ status, error: (e as Error).message, url: req.url });
    }
  }
}
