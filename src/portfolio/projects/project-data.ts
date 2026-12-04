import {httpResource, type HttpResourceRequest} from '@angular/common/http';
import {Injectable, isDevMode, type Signal} from '@angular/core';
import {createImageUrlBuilder} from '@sanity/image-url';
import project from '../../../sanity-project.json';
import {formatPrice} from './price';

export const portfolioLabel = 'Portfolio szydełkowe';

const origin = isDevMode() ? '' : `https://${project.projectId}.api.sanity.io`;
const endpoint = `${origin}/v2025-02-19/data/query/${project.dataset}`;
const images = createImageUrlBuilder(project);
const fields = '_id, title, price, image{asset, crop, hotspot, alt}';
const projectsQuery = `*[_type == "crochetProject"] | order(_createdAt desc, _id asc){${fields}}`;
const projectQuery = `*[_type == "crochetProject" && _id == $id][0]{${fields}, description, composition}`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function result(response: unknown): unknown {
  if (!isRecord(response) || !('result' in response)) throw new Error('Niepoprawna odpowiedź katalogu.');
  return response['result'];
}

function photo(image: unknown, detail: boolean, title: string) {
  const asset = isRecord(image) ? image['asset'] : null;
  const ref = isRecord(asset) ? asset['_ref'] : null;
  if (!isRecord(image) || typeof ref !== 'string' || !/^image-[a-zA-Z0-9]+-\d+x\d+-[a-z0-9]+$/.test(ref)) {
    return {src: 'assets/wloczka.svg', alt: 'Ilustracja zastępcza: motek włóczki z szydełkiem.'};
  }
  const builder = images.image({...image, asset: {_ref: ref}}).auto('format');
  const src = detail ? builder.width(1200).fit('max').url() : builder.width(720).height(480).fit('crop').url();
  const alt = typeof image['alt'] === 'string' && image['alt'].trim() ? image['alt'] : title;
  return {src, alt};
}

function parseProject(raw: unknown, detail = false) {
  if (!isRecord(raw) || typeof raw['_id'] !== 'string' || !raw['_id']) throw new Error('Brak identyfikatora pracy.');
  const title = typeof raw['title'] === 'string' && raw['title'].trim() ? raw['title'] : 'Praca bez nazwy';
  return {
    id: raw['_id'], title,
    price: formatPrice(raw['price']),
    image: photo(raw['image'], detail, title),
    description: typeof raw['description'] === 'string' ? raw['description'] : '',
    composition: typeof raw['composition'] === 'string' ? raw['composition'] : '',
  };
}

function request(query: string, bindings: Record<string, string> = {}): HttpResourceRequest {
  return {
    url: endpoint, params: {query, perspective: 'published', ...bindings},
    credentials: 'omit', cache: 'no-store', timeout: 12000,
  };
}

@Injectable({providedIn: 'root'})
export class ProjectData {
  list() {
    return httpResource(() => request(projectsQuery), {parse: response => {
      const rows = result(response);
      if (!Array.isArray(rows)) throw new Error('Niepoprawna lista prac.');
      return rows.map(row => parseProject(row));
    }});
  }

  detail(id: Signal<string | undefined>) {
    return httpResource(() => id() ? request(projectQuery, {$id: JSON.stringify(id())}) : undefined, {parse: response => {
      const item = result(response);
      return item === null ? null : parseProject(item, true);
    }});
  }
}
