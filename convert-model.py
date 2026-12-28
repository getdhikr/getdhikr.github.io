"""Prepare OpenVoiceOS model.int8.onnx for WASM. Requires onnx==1.20.1."""
from hashlib import sha256
from pathlib import Path
import sys
import onnx
from onnx import helper

source = Path(sys.argv[1])
if sha256(source.read_bytes()).hexdigest() != "91820d182c2643da79b3a858d980675a442c120a203dac2482ded90da087ebd8":
    raise ValueError("Expected pinned OpenVoiceOS model.int8.onnx")
model = onnx.load(source)
graph = model.graph
producers = {y: n for n in graph.node for y in n.output}
users = {}
for n in graph.node:
    for x in n.input:
        users.setdefault(x, []).append(n)

# Replace integer convolution + cast + rescale with convolution of
# dequantized inputs. Keep the dynamic quantizer, int8 weights and bias.
nodes = []
skip = set()
count = 0
for n in graph.node:
    if n.output[0] in skip:
        continue
    if n.op_type != "ConvInteger":
        nodes.append(n)
        continue
    cast, = users[n.output[0]]
    mul, = users[cast.output[0]]
    scale = producers[mul.input[1]]
    assert (cast.op_type, mul.op_type, scale.op_type) == ("Cast", "Mul", "Mul")
    assert scale.input[0] == producers[n.input[0]].output[1]
    skip.update([cast.output[0], mul.output[0], scale.output[0]])
    args = []
    for k in range(2):
        name = n.name + "_dq" + str(k)
        args.append(name)
        nodes.append(helper.make_node("DequantizeLinear",
                     [n.input[k], scale.input[k], n.input[k+2]], [name], name=name))
    conv = helper.make_node("Conv", args, list(mul.output), name=n.name)
    conv.attribute.extend(n.attribute)
    nodes.append(conv)
    count += 1
assert count == 57
del graph.node[:]
graph.node.extend(n for n in nodes if n.op_type == "Conv" or n.output[0] not in skip)
onnx.checker.check_model(model)
data = model.SerializeToString()
folder = Path("public/nvidia-v1")
size = 44_000_000
for i in range(0, len(data), size):
    (folder / f"model.int8.onnx.part{i // size}").write_bytes(data[i:i+size])
print(len(data), sha256(data).hexdigest())
