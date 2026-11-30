import {trackVehicles} from './tracking';
self.onmessage=(e:MessageEvent<Parameters<typeof trackVehicles>>)=>{try{self.postMessage({result:trackVehicles(...e.data)});}catch(error){self.postMessage({error:(error as Error).message});}};
