import ctypes as C,numpy as np,sys,os
m=sys.argv[1]; x=np.load(f'out/lm_{m}.npy').astype('f4').copy(); H,W,_=x.shape; y=np.zeros_like(x)
l=C.CDLL('venv/lib/python3.13/site-packages/bpy/lib/libOpenImageDenoise.so.2',mode=C.RTLD_GLOBAL); V=C.c_void_p
l.oidnNewDevice.restype=V; l.oidnNewDevice.argtypes=[C.c_int]; l.oidnCommitDevice.argtypes=[V]; l.oidnNewFilter.restype=V; l.oidnNewFilter.argtypes=[V,C.c_char_p]
l.oidnSetSharedFilterImage.argtypes=[V,C.c_char_p,V,C.c_int]+[C.c_size_t]*5; l.oidnCommitFilter.argtypes=[V]; l.oidnExecuteFilter.argtypes=[V]; l.oidnGetDeviceError.argtypes=[V,C.POINTER(C.c_char_p)]
d=l.oidnNewDevice(1); l.oidnCommitDevice(d); f=l.oidnNewFilter(d,b'RT')
for n,a in((b'color',x),(b'output',y)): l.oidnSetSharedFilterImage(f,n,a.ctypes.data,3,W,H,0,0,0)
l.oidnSetFilterBool.argtypes=[V,C.c_char_p,C.c_bool]; l.oidnSetFilterBool(f,b'hdr',True); l.oidnCommitFilter(f); l.oidnExecuteFilter(f); e=C.c_char_p(); print('err',l.oidnGetDeviceError(d,C.byref(e)),e.value)
print(m,float(x.mean()),float(y.mean()),float(np.abs(x-y).mean())); assert abs(y.mean()/x.mean()-1)<.1; np.save(f'out/lm_{m}_dn.npy',y.astype('f2'))
