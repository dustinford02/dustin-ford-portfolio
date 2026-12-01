import {renderToString} from 'react-dom/server';
import {App,routes,titles} from './App.jsx';
export {routes,titles};
export function render(path){return renderToString(<App path={path}/>)}
