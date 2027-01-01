'use strict';
const fs = require('node:fs');
const { zlibSync, unzlibSync } = require('fflate');
const read = path => fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n');
const meta = JSON.parse(read('package.json'));
function vendor(name) {
  return read('node_modules/' + name).replace(/\/\/# sourceMappingURL=[^\n]*\s*$/, '');
}
// A TV with little memory has to receive our entire module on each navigation.
// Keep a single local, reproducible copy of Babel, inflated only if necessary.
const source = Buffer.from(vendor('@babel/standalone/babel.min.js'));
const packed = zlibSync(source, {level:9});
if (!source.equals(unzlibSync(packed))) throw Error('Compiler corrupted during build');
const js = read('src/module.js')
 .replace('/*START_URL*/', () => JSON.stringify(meta.websiteURL))
 .replace('/*VERSION*/', () => JSON.stringify(meta.version))
 .replace('/*POLYFILLS*/', () => vendor('core-js-bundle/minified.js'))
 .replace('/*INTERSECTION*/', () => vendor('intersection-observer/intersection-observer.js'))
 .replace('/*RESIZE*/', () => vendor('resize-observer-polyfill/dist/ResizeObserver.js'))
 .replace('/*INFLATER*/', () => vendor('fflate/umd/index.js'))
 .replace('/*COMPILER*/', () => JSON.stringify(Buffer.from(packed).toString('base64')))
 .replace('/*REMOTE*/', () => read('src/remote.js').replace('/*READER*/', () => read('src/reader.js')));
const notices = Object.keys(meta.devDependencies).map(id => id+' '+meta.devDependencies[id]+'\n'+
    (id === 'intersection-observer' ? read('notices/intersection-observer.txt') : read('node_modules/'+id+'/LICENSE'))).join('\n');
const files = {'browser.js':js, 'THIRD_PARTY.txt':notices};
for (const [file,body] of Object.entries(files)) {
  if (!process.argv.includes('--check')) fs.writeFileSync(file,body);
  else if (read(file) !== body) throw Error('Run npm run build to update '+file);
}
