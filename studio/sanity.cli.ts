import {defineCliConfig} from 'sanity/cli';
import project from '../sanity-project.json';

export default defineCliConfig({api: project});
