"""Freeze the approved linear-color shader into a portable GLB, preserving all meshes.

Run with Blender's bundled Python. JPEG decoding uses Windows System.Drawing;
PNG encoding is lossless. No Blender re-export, packing, or optimization occurs.
"""
from pathlib import Path
import copy,hashlib,json,struct,subprocess,sys,zlib
import numpy as np

ROOT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]
OUT=ROOT/'outputs'
WORK=ROOT/'work'/'walnut-release'
WORK.mkdir(exist_ok=True)
SOURCE=OUT/'gladiator-arena-shield-d8-recessed.glb'
DESTINATION=OUT/'gladiator-arena-shield-d8-black-walnut-v1.1.glb'
SOURCE_HASH='5702ee582e397c03619c39919014aa1c4c59e49faf6c759ef26cd4c809501fb0'

def sha(data):return hashlib.sha256(data).hexdigest()
def read_glb(path):
 raw=path.read_bytes()
 magic,version,total=struct.unpack_from('<4sII',raw)
 assert magic==b'glTF' and version==2 and total==len(raw)
 length,kind=struct.unpack_from('<I4s',raw,12)
 assert kind==b'JSON'
 graph=json.loads(raw[20:20+length])
 bin_length,kind=struct.unpack_from('<I4s',raw,20+length)
 assert kind==b'BIN\0'
 binary=raw[28+length:28+length+bin_length]
 return raw,graph,binary

raw,original,binary=read_glb(SOURCE)
assert sha(raw)==SOURCE_HASH
graph=copy.deepcopy(original)
body=graph['materials'][0]
assert body['name'].startswith('Original D8 wood')
assert body['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1,1])==[1,1,1,1]
image_index=graph['textures'][body['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
old_view=graph['bufferViews'][graph['images'][image_index]['bufferView']]
image_bytes=binary[old_view.get('byteOffset',0):old_view.get('byteOffset',0)+old_view['byteLength']]
source_image=WORK/'original-body.jpg'
source_image.write_bytes(image_bytes)
decoded_path=WORK/'original-body.bgra'
decoded=subprocess.run(['pwsh','-NoProfile','-File',str(Path(__file__).with_name('decode-texture.ps1')),'-InputPath',str(source_image),'-OutputPath',str(decoded_path)],check=True,capture_output=True,text=True)
info=json.loads(decoded.stdout)
width,height=info['width'],info['height']
bgra=np.fromfile(decoded_path,dtype=np.uint8).reshape(height,width,4)
assert np.all(bgra[:,:,3]==255)
srgb=bgra[:,:,[2,1,0]].astype(np.float64)/255
linear=np.where(srgb<=.04045,srgb/12.92,((srgb+.055)/1.055)**2.4)
luma=linear@np.array([.2126,.7152,.0722])
approved=(luma[:,:,None]*.70+linear*.30)*np.array([.42,.36,.28])
encoded=np.where(approved<=.0031308,approved*12.92,1.055*approved**(1/2.4)-.055)
pixels=np.rint(np.clip(encoded,0,1)*255).astype(np.uint8)
def chunk(kind,data):return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data)&0xffffffff)
scanlines=b''.join(b'\0'+row.tobytes() for row in pixels)
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',width,height,8,2,0,0,0))+chunk(b'sRGB',b'\0')+chunk(b'IDAT',zlib.compress(scanlines,9))+chunk(b'IEND',b'')
(OUT/'black-walnut-body-basecolor.png').write_bytes(png)
payload=bytearray(binary)
while len(payload)%4:payload.append(0)
new_view=len(graph['bufferViews'])
graph['bufferViews'].append({'buffer':0,'byteOffset':len(payload),'byteLength':len(png)})
payload.extend(png)
while len(payload)%4:payload.append(0)
graph['buffers'][0]['byteLength']=len(payload)
graph['images'][image_index]={'name':'Approved Black Walnut body - linear shader baked','bufferView':new_view,'mimeType':'image/png'}
graph.setdefault('asset',{}).setdefault('extras',{})['assetStudioApproval']={
 'version':'1.1','approvedBy':'Spencer','approvedOn':'2026-12-11',
 'selection':'Second-from-left finish: Black Walnut body; original buckler and bronze center',
 'sourceSHA256':SOURCE_HASH,'geometryChanged':False,'shieldMaterialChanged':False,
}
json_bytes=json.dumps(graph,separators=(',',':'),ensure_ascii=False).encode('utf-8')
json_bytes+=b' '*((-len(json_bytes))%4)
result=struct.pack('<4sII',b'glTF',2,28+len(json_bytes)+len(payload))+struct.pack('<I4s',len(json_bytes),b'JSON')+json_bytes+struct.pack('<I4s',len(payload),b'BIN\0')+payload
DESTINATION.write_bytes(result)

# Independently reopen and verify the actual exported payload.
reopened,after,after_bin=read_glb(DESTINATION)
assert after_bin[:len(binary)]==binary
for key in ['nodes','scenes','scene','meshes','accessors','materials','textures','samplers']:
 assert after.get(key)==original.get(key),key
assert after['images'][1:]==original['images'][1:]
assert after['bufferViews'][:-1]==original['bufferViews']
v=after['bufferViews'][after['images'][0]['bufferView']]
assert after_bin[v['byteOffset']:v['byteOffset']+v['byteLength']]==png
assert not any('uri' in item for item in after['images']+after['buffers'])
encoded_error=np.abs(pixels.astype(np.float64)/255-encoded)
assert encoded_error.max()<=.5/255+1e-12
report={
 'version':'1.1','asset':'Approved Wood Defense Die — Black Walnut','source':str(SOURCE),'sourceSHA256':SOURCE_HASH,
 'file':str(DESTINATION),'sha256':sha(reopened),'bytes':len(reopened),'selfContained':True,
 'allOriginalBinaryBytesPreserved':True,'geometryNormalsUVsAndTransformsUnchanged':True,
 'shieldMaterialAndAllShieldTexturesUnchanged':True,'bodyNormalAndMetalRoughnessTexturesUnchanged':True,
 'onlyVisualChange':'Body base-color image, using the approved Lab shader in linear color space',
 'finish':{'luminance':[.2126,.7152,.0722],'chroma':.30,'RGBMultiplier':[.42,.36,.28]},
 'texture':{'width':width,'height':height,'sha256':sha(png),'maxSRGBQuantizationError':float(encoded_error.max())},
 'shieldFaces':[0,2,5,7],'plainFaces':[1,3,4,6],'sharedShieldEdges':0,
 'faces':{'Block':4,'Blank':4},'nominalProbabilities':{'Block':.5,'Blank':.5},
}
(OUT/'black-walnut-validation.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2),flush=True)
