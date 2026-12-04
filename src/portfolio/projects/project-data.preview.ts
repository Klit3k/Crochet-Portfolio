import {Injectable, resource, type Signal} from '@angular/core';
import scarf from '../../../data/szalik.json';
import {formatPrice} from './price';

export const portfolioLabel = 'Podgląd · fikcyjne prace';

// Tylko treść dwóch opublikowanych prac demonstracyjnych i lokalne ilustracje.
const projects = [
  {
    id: 'szalik-w-kolorze-owsa',
    title: scarf.title,
    description: scarf.description,
    composition: scarf.composition,
    price: formatPrice(scarf.price),
    image: {src: 'assets/szalik.svg', alt: 'Ilustracja owsianego szalika z frędzlami.'},
  },
  {
    id: 'czapka-w-kolorze-wrzosu',
    title: 'Czapka w kolorze wrzosu',
    description: 'Drobne oczka tworzą miękki, sprężysty splot. Wywinięty brzeg otula uszy, a przygaszony wrzos przypomina kolor łąki pod koniec lata.',
    composition: '70% wełna, 30% bawełna',
    price: formatPrice(89),
    image: {src: 'assets/wloczka.svg', alt: 'Ilustracja zastępcza: motek włóczki z szydełkiem.'},
  },
];

@Injectable({providedIn: 'root'})
export class ProjectData {
  list() {
    return resource({loader: async () => projects});
  }

  detail(id: Signal<string | undefined>) {
    return resource({params: id, loader: async ({params}) => projects.find(work => work.id === params) ?? null});
  }
}
