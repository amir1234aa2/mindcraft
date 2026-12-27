import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import minecraftData from 'minecraft-data';
import mineflayer from 'mineflayer';
import settings from '../../settings.js';

const require = createRequire(import.meta.url);
const requireFromMineflayer = createRequire(require.resolve('mineflayer'));
const createRegistry = requireFromMineflayer('prismarine-registry');

const versions = [
    ['26.4', 778],
    ['26.4.1', 779],
];

for (const [version, protocol] of versions) {
    test('Minecraft ' + version + ' data exposes protocol ' + protocol, () => {
        const data = minecraftData(version);
        assert.ok(data, 'minecraft-data must return data for ' + version);
        assert.equal(data.version.minecraftVersion, version);
        assert.equal(data.version.version, protocol);
        assert.ok(data.blocksByName.stone, 'stone block data must be present');
        assert.ok(data.itemsByName.stone, 'stone item data must be present');
        assert.ok(data.entitiesByName.zombie, 'zombie entity data must be present');
        assert.ok(data.recipes, 'recipe data must be present');

        const registry = createRegistry(version);
        assert.equal(registry.version.minecraftVersion, version);
        assert.equal(registry.version.version, protocol);
        assert.ok(registry.blocksByName.stone, 'registry must expose the stone block');
        assert.ok(registry.itemsByName.stone, 'registry must expose the stone item');
    });

    test('Mineflayer initializes its client registry for Minecraft ' + version, () => {
        const client = new EventEmitter();
        client.wait_connect = true;
        client.version = version;
        client.startConnection = () => {};
        client.end = () => {};
        client.write = () => {};

        const bot = mineflayer.createBot({
            client,
            autoConnect: false,
            version,
            loadInternalPlugins: false,
            username: 'mindcraft-compat-test',
            auth: 'offline',
            logErrors: false,
        });

        assert.equal(typeof bot.connect, 'function');
        client.emit('connect');
        assert.equal(bot.version, version);
        assert.equal(bot.protocolVersion, protocol);
        assert.equal(bot.registry.version.version, protocol);
        assert.ok(bot.registry.blocksByName.stone);
        bot.end();
    });
}

test('insecure code execution remains disabled in the default settings', () => {
    assert.equal(settings.allow_insecure_coding, false);
});

test('the fork uses the 26.4-capable Mineflayer implementation', () => {
    assert.equal(mineflayer.latestSupportedVersion, '26.4.1');
    assert.ok(mineflayer.testedVersions.includes('26.4'));
    assert.ok(mineflayer.testedVersions.includes('26.4.1'));
});
