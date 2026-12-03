// Import first in any script that reads content: fills the store before content modules evaluate.
import {loadSnapshot} from '../src/test/content';

loadSnapshot();
