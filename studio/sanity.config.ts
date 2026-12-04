import {defineConfig, defineField, defineType} from 'sanity';
import {structureTool} from 'sanity/structure';
import project from '../sanity-project.json';

const crochetProject = defineType({
  name: 'crochetProject',
  title: 'Praca szydełkowa',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Nazwa pracy', type: 'string', validation: rule => rule.required()}),
    defineField({name: 'description', title: 'Opis', type: 'text', rows: 4}),
    defineField({name: 'composition', title: 'Skład i materiały', type: 'string'}),
    defineField({name: 'price', title: 'Cena (zł)', type: 'number', validation: rule => rule.min(0).precision(2)}),
    defineField({
      name: 'image', title: 'Zdjęcie pracy', type: 'image', options: {hotspot: true},
      fields: [defineField({
        name: 'alt', title: 'Opis zdjęcia dla czytników ekranu', type: 'string',
        validation: rule => rule.required().warning('Opisz wygląd pracy na zdjęciu.'),
      })],
    }),
  ],
  preview: {select: {title: 'title', subtitle: 'composition', media: 'image'}},
});

export default defineConfig({
  ...project,
  name: 'default',
  title: 'Pracownia splotu',
  plugins: [structureTool()],
  schema: {types: [crochetProject]},
});
